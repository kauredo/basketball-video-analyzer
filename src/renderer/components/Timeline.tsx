import React, { useState, useMemo, useRef, useCallback, useEffect, useLayoutEffect } from "react";
import { useTranslation } from "react-i18next";
import styles from "../styles/Timeline.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faClock, faSearch } from "@fortawesome/free-solid-svg-icons";
import { useDismissableMenu } from "../hooks/useDismissableMenu";
import { liveDuration, markPhase, markedRegion } from "../utils/marking";
import {
  MAX_ZOOM,
  MIN_ZOOM,
  followScroll,
  markingZoom,
  pxPerSecond,
  rulerTicks,
  scrollToTime,
  stepZoom,
  visibleRange,
  zoomTransition,
  type Geometry,
} from "../utils/timelineZoom";
import { buildLanes } from "../utils/timelineLanes";
import SelectField from "./SelectField";

import { Clip, Category } from "../../types/global";
import {
  categoryFamily,
  categoryPath,
  categoryTree,
  clipInCategory,
  parseIds,
} from "../utils/clipFilters";
import { formatDuration } from "../utils/format";
import { ClipCategoryTags } from "./CategoryTag";
import { DEFAULT_CATEGORY_COLOR, STATUS_GLYPH, statusLabelKey } from "../utils/constants";
import {
  LIST_WIDTHS,
  ListColumn,
  ListWidth,
  clipNumbers,
  compareByStart,
  listColumns,
} from "../utils/clipList";

const WIDTH_CLASS: Record<ListWidth, string> = {
  narrow: styles.listNarrow,
  wide: styles.listWide,
  full: styles.listFull,
};

interface TimelineProps {
  clips: Clip[];
  categories: Category[];
  currentTime: number;
  videoDuration: number;
  markInTime: number | null;
  markOutTime: number | null;
  onTimeSeek: (time: number) => void;
  onClipSelect: (clip: Clip) => void;
  listWidth: ListWidth;
  onListWidthChange: (width: ListWidth) => void;
}

export const Timeline: React.FC<TimelineProps> = ({
  clips,
  categories,
  currentTime,
  videoDuration,
  markInTime,
  markOutTime,
  onTimeSeek,
  onClipSelect,
  listWidth,
  onListWidthChange,
}) => {
  const { t } = useTranslation();
  const [selectedClip, setSelectedClip] = useState<Clip | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState<number | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const tree = useMemo(() => categoryTree(categories), [categories]);
  // A parent filter takes in its subcategories' clips, as the side panel does.
  const family = useMemo(() => categoryFamily(tree), [tree]);

  // Filter clips based on search and category filter
  const filteredClips = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return clips.filter(clip => {
      const matchesSearch =
        clip.title.toLowerCase().includes(term) || clip.notes?.toLowerCase().includes(term);
      const matchesCategory =
        filterCategory === null || clipInCategory(clip, filterCategory, family);
      return matchesSearch && matchesCategory;
    });
  }, [clips, searchTerm, filterCategory, family]);

  // Position along the timeline as a percentage; 0 until the duration is known,
  // so nothing is placed at NaN% while the video loads.
  const percentOf = (seconds: number): number =>
    videoDuration > 0 ? (seconds / videoDuration) * 100 : 0;

  // Calculate timeline width based on zoom
  const timelineWidth = `${zoomLevel * 100}%`;

  // One lane per category, empty ones included; blocks and counts follow the filter.
  const lanes = useMemo(
    () =>
      buildLanes(
        tree,
        filteredClips.map(c => ({ id: c.id, categoryIds: parseIds(c.categories) })),
        family
      ),
    [tree, filteredClips, family]
  );
  const clipById = useMemo(() => new Map(filteredClips.map(c => [c.id, c])), [filteredClips]);

  const region = markedRegion(markInTime, markOutTime, currentTime);
  // Across ruler and lanes: x = label column + track width × fraction.
  const acrossTrack = (start: number, end: number): React.CSSProperties => ({
    left: `calc(var(--lane-label) + (100% - var(--lane-label)) * ${percentOf(start) / 100})`,
    width: `calc((100% - var(--lane-label)) * ${(percentOf(end) - percentOf(start)) / 100})`,
  });

  // Zoom geometry, measured at the moment of use: the side panel and the
  // layout presets change the width.
  const scrollRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const measure = (): Geometry => ({
    duration: videoDuration,
    viewportPx: scrollRef.current?.clientWidth ?? 0,
    labelPx: labelRef.current?.getBoundingClientRect().width ?? 0,
  });
  // The same widths in state, so the ruler and the overview follow a resize.
  const [viewport, setViewport] = useState({ viewportPx: 0, labelPx: 0 });
  const zoomRef = useRef(zoomLevel);
  zoomRef.current = zoomLevel;
  const lastScrollRef = useRef(0);
  const lastGeometryRef = useRef<Geometry | null>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    lastGeometryRef.current = null;
    const observer = new ResizeObserver(() => {
      const g = measure();
      // A resize while zoomed keeps the same time at the left of the window.
      const prev = lastGeometryRef.current;
      if (prev && g.duration > 0 && prev.viewportPx !== g.viewportPx && zoomRef.current > MIN_ZOOM) {
        const { start } = visibleRange(prev, zoomRef.current, lastScrollRef.current);
        el.scrollLeft = start * pxPerSecond(g, zoomRef.current);
      }
      lastGeometryRef.current = g;
      setViewport({ viewportPx: g.viewportPx, labelPx: g.labelPx });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [listWidth, videoDuration]);
  const geometry: Geometry = { duration: videoDuration, ...viewport };
  const ticks = rulerTicks(geometry, zoomLevel);
  const trackPx = zoomLevel * viewport.viewportPx - viewport.labelPx;
  // ~52px fits "85:39" in Plex Mono 11; a label closer to the end would overflow the track.
  const labelFits = (time: number) =>
    videoDuration > 0 && ((videoDuration - time) / videoDuration) * trackPx >= 52;

  const [scrollLeft, setScrollLeft] = useState(0);
  // The zoom and scroll from before Z, restored on M or Esc.
  const [autoZoom, setAutoZoom] = useState<{ prevZoom: number; prevScroll: number } | null>(null);
  const pendingScroll = useRef<((zoom: number) => number) | null>(null);
  const prevPhaseRef = useRef(markPhase(markInTime, markOutTime));
  const prevInRef = useRef(markInTime);

  // A new zoom changes the content width, so its scroll lands once the
  // wrapper has that width and before paint.
  const zoomThenScroll = (zoom: number, scroll: (zoom: number) => number) => {
    if (zoom === zoomLevel) {
      if (scrollRef.current) scrollRef.current.scrollLeft = scroll(zoom);
      return;
    }
    pendingScroll.current = scroll;
    setZoomLevel(zoom);
  };
  useLayoutEffect(() => {
    const scroll = pendingScroll.current;
    pendingScroll.current = null;
    if (scroll && scrollRef.current) scrollRef.current.scrollLeft = scroll(zoomLevel);
  }, [zoomLevel]);

  useLayoutEffect(() => {
    const next = markPhase(markInTime, markOutTime);
    const step = zoomTransition(prevPhaseRef.current, next);
    if (step === "enter" && markInTime !== null) {
      // Kept from the first Z, so the coach returns to the zoom from before it.
      setAutoZoom(saved => saved ?? { prevZoom: zoomLevel, prevScroll: scrollRef.current?.scrollLeft ?? 0 });
      zoomThenScroll(markingZoom(measure(), zoomLevel), z => scrollToTime(measure(), z, markInTime));
    } else if (step === "exit" && autoZoom) {
      const { prevZoom, prevScroll } = autoZoom;
      setAutoZoom(null);
      zoomThenScroll(prevZoom, () => prevScroll);
    } else if (step === null && next === "marking" && markInTime !== null && markInTime !== prevInRef.current) {
      zoomThenScroll(zoomLevel, z => scrollToTime(measure(), z, markInTime));
    }
    prevPhaseRef.current = next;
    prevInRef.current = markInTime;
  }, [markInTime, markOutTime]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!autoZoom || !el) return;
    const next = followScroll(measure(), zoomLevel, currentTime, el.scrollLeft);
    if (Math.abs(next - el.scrollLeft) >= 1) el.scrollLeft = next;
  }, [autoZoom, zoomLevel, currentTime]);

  // A zoom the coach picks wins over the automatic one.
  const zoomBy = (direction: -1 | 1) => {
    setAutoZoom(null);
    setZoomLevel(z => stepZoom(z, direction));
  };

  const shown = visibleRange(geometry, zoomLevel, scrollLeft);
  const firstCategoryColor = (clip: Clip): string => {
    const [id] = parseIds(clip.categories);
    if (id === undefined) return DEFAULT_CATEGORY_COLOR;
    return categoryPath(tree, id)?.category.color || DEFAULT_CATEGORY_COLOR;
  };
  const markDuration = liveDuration(markInTime, markOutTime, currentTime);

  const [legendOpen, setLegendOpen] = useState(false);
  const legendButtonRef = useRef<HTMLButtonElement>(null);
  const legendRef = useRef<HTMLDivElement>(null);
  // Closed on the next task: the popover must still be mounted when its own
  // Escape handler runs, or the key reaches VideoPlayer and clears the marks.
  const closeLegend = useCallback(() => {
    if (legendRef.current?.contains(document.activeElement)) {
      legendButtonRef.current?.focus();
    }
    setTimeout(() => setLegendOpen(false));
  }, []);
  useDismissableMenu(legendOpen, closeLegend, [legendButtonRef, legendRef]);
  useEffect(() => {
    if (legendOpen) legendRef.current?.focus();
  }, [legendOpen]);

  // Format time for display
  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}:${secs.toString().padStart(2, "0")}`;
  };

  // Handle timeline click for seeking
  const handleTimelineClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    // Calculate percentage relative to the zoomed width
    const percentage = (clickX / rect.width) * 100;
    const newTime = (percentage / 100) * videoDuration;

    onTimeSeek(Math.max(0, Math.min(videoDuration, newTime)));
  };

  // Handle a click on a timeline segment, seeking to the clicked point inside it
  const handleClipClick = (clip: Clip, event: React.MouseEvent) => {
    event.stopPropagation();
    setSelectedClip(clip);
    onClipSelect(clip);

    // Calculate the exact time within the clip based on click position
    const clipElement = event.currentTarget as HTMLElement;
    const rect = clipElement.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickPercentage = clickX / rect.width;

    // Calculate the time within the clip's duration
    const clipDuration = clip.end_time - clip.start_time;
    const timeWithinClip = clickPercentage * clipDuration;
    const exactTime = clip.start_time + timeWithinClip;

    // Clamp to clip boundaries
    const clampedTime = Math.max(
      clip.start_time,
      Math.min(clip.end_time, exactTime)
    );

    onTimeSeek(clampedTime);
  };

  // The list: one row per clip, numbered by position in the whole recording
  const numbers = useMemo(() => clipNumbers(clips), [clips]);
  const shownClips = useMemo(() => [...filteredClips].sort(compareByStart), [filteredClips]);
  const columns = listColumns({
    width: listWidth,
    singleCategory: filterCategory !== null,
    anyStatus: shownClips.some(c => c.status),
  });

  const selectFromList = (clip: Clip) => {
    setSelectedClip(clip);
    onClipSelect(clip); // App seeks to start_time, switching recording if needed
  };

  // Only Enter belongs to the row. Space, Escape and quick-tag digits bubble to
  // VideoPlayer's document listener, so "click a clip, press Space" plays it.
  const onRowKey = (e: React.KeyboardEvent, clip: Clip) => {
    if (e.key === "Enter") {
      e.stopPropagation();
      selectFromList(clip);
    } else if (e.key === " ") {
      e.preventDefault(); // stop the list scrolling; VideoPlayer ignores defaultPrevented
    }
  };

  const headerLabel = (col: ListColumn): React.ReactNode => {
    switch (col) {
      case "number":
        return <abbr title={t("app.timeline.clipNumber")}>#</abbr>;
      case "time":
        return t("app.timeline.time");
      case "category":
        return t("app.timeline.category");
      case "title":
        return t("app.timeline.clipTitle");
      case "notes":
        return t("app.timeline.notes");
      case "duration":
        return t("app.timeline.durationHeader");
      case "status":
        return t("app.clips.table.columnStatus");
    }
  };

  const cell = (col: ListColumn, clip: Clip): React.ReactNode => {
    switch (col) {
      case "number":
        return numbers.get(clip.id);
      case "time":
        return formatDuration(clip.start_time);
      case "category":
        return (
          <div className={styles.chips}>
            <ClipCategoryTags clip={clip} categories={tree} />
          </div>
        );
      case "title":
        return (
          <>
            <span className={styles.clipTitle}>{clip.title}</span>
            {listWidth === "narrow" && clip.notes && (
              <span className={styles.rowNote}>{clip.notes}</span>
            )}
          </>
        );
      case "notes":
        return <span className={styles.notes}>{clip.notes}</span>;
      case "duration":
        return formatDuration(clip.end_time - clip.start_time);
      case "status":
        return clip.status ? (
          <span className={clip.status === "cut" ? styles.statusDiscard : undefined}>
            <span aria-hidden="true">{STATUS_GLYPH[clip.status]}</span> {t(statusLabelKey(clip.status))}
          </span>
        ) : "";
    }
  };

  return (
    <div className={styles.timeline}>
      <div className={styles.timelineContent}>
        {/* Left Panel: Clips Table */}
        <div className={`${styles.clipsPanel} ${WIDTH_CLASS[listWidth]}`}>
          <div className={styles.clipsPanelHeader}>
            {/* Row 1: this list's own search and category; row 2: list width */}
            <div className={styles.controls}>
              <div className={styles.searchBox}>
                <FontAwesomeIcon icon={faSearch} />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder={t("app.timeline.search")}
                  value={searchTerm}
                  onChange={e => {
                    e.stopPropagation();
                    setSearchTerm(e.target.value);
                  }}
                  onKeyDown={e => {
                    e.stopPropagation();
                  }}
                  className={styles.searchInput}
                  aria-label={t("app.timeline.search")}
                />
              </div>

              <SelectField
                wrapClassName={styles.selectWrap}
                chevronClassName={styles.selectChevron}
                value={filterCategory || ""}
                onChange={e =>
                  setFilterCategory(
                    e.target.value ? Number(e.target.value) : null
                  )
                }
                className={styles.categoryFilter}
                aria-label={t("app.timeline.category")}
              >
                <option value="">{t("app.timeline.allCategories")}</option>
                {categories
                  .filter(cat => !cat.parent_id) // Parent categories
                  .map(parentCategory => [
                    // Parent category option
                    <option key={parentCategory.id} value={parentCategory.id}>
                      {parentCategory.name}
                    </option>,
                    // Subcategory options
                    ...(parentCategory.children || []).map(subcategory => (
                      <option key={subcategory.id} value={subcategory.id}>
                        └ {subcategory.name}
                      </option>
                    )),
                  ])
                  .flat()}
              </SelectField>
            </div>

              <div className={styles.listWidthRow}>
                <span className={styles.listWidthLabel} id="timeline-list-width">
                  {t("app.timeline.listWidth")}
                </span>
                <div
                  role="group"
                  aria-labelledby="timeline-list-width"
                  className={styles.segmented}
                >
                  {LIST_WIDTHS.map(w => (
                    <button
                      key={w}
                      type="button"
                      aria-pressed={listWidth === w}
                      className={`${styles.segment} ${listWidth === w ? styles.segmentOn : ""}`}
                      onClick={() => onListWidthChange(w)}
                    >
                      {t(`app.timeline.width${w[0].toUpperCase()}${w.slice(1)}`)}
                    </button>
                  ))}
                </div>
              </div>
          </div>

          {/* Clips Table */}
          <div className={styles.clipsTable}>
            {shownClips.length === 0 ? (
              <div className={styles.emptyState}>
                <FontAwesomeIcon icon={faClock} />
                <p>{t("app.timeline.noClips")}</p>
                <p className={styles.emptyStateGuidance}>{t("app.timeline.noClipsGuidance")}</p>
              </div>
            ) : (
              <table className={styles.clipsTableElement}>
                <thead>
                  <tr>
                    {columns.map(col => <th key={col} scope="col" className={styles[`col_${col}`]}>{headerLabel(col)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {shownClips.map(clip => (
                    <tr
                      key={clip.id}
                      className={selectedClip?.id === clip.id ? styles.selected : undefined}
                      onClick={() => selectFromList(clip)}
                      onKeyDown={e => onRowKey(e, clip)}
                      tabIndex={0}
                      aria-current={selectedClip?.id === clip.id ? "true" : undefined}
                    >
                      {columns.map(col => <td key={col} className={styles[`col_${col}`]}>{cell(col, clip)}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right Panel: Visual Timeline, hidden while the list takes the whole panel */}
        {listWidth !== "full" && (
        <div className={styles.timelinePanel}>
          <div className={styles.timelinePanelHeader}>
            {zoomLevel > 1 && videoDuration > 0 && (
              <div className={styles.overview} aria-hidden="true">
                <span className={styles.overviewLabel}>{t("app.timeline.wholeGame")}</span>
                <div className={styles.overviewStrip}>
                  {filteredClips.map(clip => (
                    <span
                      key={clip.id}
                      className={styles.overviewTick}
                      style={{
                        left: `${percentOf(clip.start_time)}%`,
                        backgroundColor: firstCategoryColor(clip),
                      }}
                    />
                  ))}
                  <span
                    className={styles.overviewWindow}
                    style={{
                      left: `${percentOf((shown.start + shown.end) / 2)}%`,
                      width: `max(12px, ${percentOf(shown.end) - percentOf(shown.start)}%)`,
                    }}
                  />
                </div>
              </div>
            )}
            <div
              role="group"
              aria-label={t("app.video.zoomTimeline")}
              className={styles.zoomControls}
            >
              <button
                type="button"
                className={styles.zoomButton}
                aria-label={t("app.timeline.zoomOut")}
                disabled={zoomLevel <= MIN_ZOOM}
                onClick={() => zoomBy(-1)}
              >
                −
              </button>
              <span className={styles.zoomValue} aria-live="polite">
                {Math.round(zoomLevel)}x
              </span>
              <button
                type="button"
                className={styles.zoomButton}
                aria-label={t("app.timeline.zoomIn")}
                disabled={zoomLevel >= MAX_ZOOM}
                onClick={() => zoomBy(1)}
              >
                +
              </button>
            </div>
            <span className={styles.headerDivider} aria-hidden="true" />
            <button
              ref={legendButtonRef}
              type="button"
              className={styles.legendButton}
              onClick={() => setLegendOpen(open => !open)}
              aria-label={t("app.timeline.legendButton")}
              aria-haspopup="dialog"
              aria-expanded={legendOpen}
              aria-controls="tl-legend"
            >
              {t("app.timeline.legend")}
            </button>
            {legendOpen && (
              <div
                id="tl-legend"
                ref={legendRef}
                role="dialog"
                tabIndex={-1}
                aria-label={t("app.timeline.legendButton")}
                className={styles.legendPopover}
                onKeyDown={e => {
                  // Escape closes the legend only; it must not also clear the marks.
                  if (e.key === "Escape") e.stopPropagation();
                }}
              >
                <ul className={styles.legendList}>
                  <li>
                    <span className={styles.legendSwatch} aria-hidden="true">
                      <span className={styles.legendSelected} />
                    </span>
                    {t("app.timeline.selectedClip")}
                  </li>
                  <li>
                    <span className={styles.legendSwatch} aria-hidden="true">
                      <span className={styles.legendChild} />
                    </span>
                    {t("app.timeline.legendChildClip")}
                  </li>
                  <li>
                    <span className={styles.legendSwatch} aria-hidden="true">
                      <span className={styles.legendPlayhead} />
                    </span>
                    {t("app.timeline.currentPosition")}
                  </li>
                  <li>
                    <span className={styles.legendSwatch} aria-hidden="true">
                      <span className={styles.legendMarked} />
                    </span>
                    {t("app.timeline.legendMarked")}
                  </li>
                </ul>
              </div>
            )}
          </div>

          {/* Timeline Scroll Container */}
          <div
            ref={scrollRef}
            className={styles.timelineScrollContainer}
            onScroll={e => {
              lastScrollRef.current = e.currentTarget.scrollLeft;
              setScrollLeft(e.currentTarget.scrollLeft);
            }}
          >
            <div className={styles.timelineContentWrapper} style={{ width: timelineWidth }}>
              {/* Ruler: a sticky cell over the label column, then the marks on the same track width as the lanes */}
              <div className={styles.timelineRuler}>
                <div className={styles.rulerLabelCell} ref={labelRef}>
                  <span role="status" className={styles.zoomedLabel}>
                    {autoZoom ? t("app.timeline.zoomedToMark") : ""}
                  </span>
                </div>
                <div className={styles.rulerTrack}>
                  {ticks.times.map(time => (
                    <div key={time} className={styles.rulerMark} style={{ left: `${percentOf(time)}%` }}>
                      <div className={styles.rulerLine} />
                      {labelFits(time) && <span className={styles.rulerLabel}>{formatTime(time)}</span>}
                    </div>
                  ))}
                  {/* The ruler sticks over the lanes, so it repeats the region (as the duration tab) and the playhead */}
                  {region && markDuration !== null && videoDuration > 0 && (
                    <div
                      className={styles.durationTab}
                      style={{
                        left: `${percentOf(region.start)}%`,
                        width: `${percentOf(region.end) - percentOf(region.start)}%`,
                      }}
                      aria-hidden="true"
                    >
                      {formatDuration(markDuration)}
                    </div>
                  )}
                  {videoDuration > 0 && (
                    <div
                      className={styles.rulerPlayhead}
                      style={{ left: `${percentOf(currentTime)}%` }}
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>

              {/* Timeline Tracks */}
              <div className={styles.timelineTracks}>
                {lanes.map((lane, trackIndex) => {
                  const color = lane.category.color || DEFAULT_CATEGORY_COLOR;
                  const child = lane.parentId !== null;
                  return (
                    <div key={lane.category.id} className={styles.timelineTrack}>
                      <div className={styles.trackLabelSticky}>
                        <div
                          className={`${styles.trackColorIndicator} ${
                            styles[`markerShape${trackIndex % 3}`]
                          }`}
                          style={{ backgroundColor: color }}
                        />
                        <span
                          className={`${styles.trackName} ${
                            child ? styles.subcategoryTrack : ""
                          }`}
                        >
                          {child && "└ "}
                          {lane.category.name}
                        </span>
                        <span className={styles.trackCount}>({lane.count})</span>
                      </div>

                      <div className={styles.trackTimeline} onClick={handleTimelineClick}>
                        {lane.ownClipIds.map(id => {
                          const clip = clipById.get(id)!;
                          return (
                            <div
                              key={id}
                              className={`${styles.timelineClip} ${
                                styles[`markerShape${trackIndex % 3}`]
                              } ${selectedClip?.id === id ? styles.selectedClip : ""}`}
                              style={{
                                left: `${percentOf(clip.start_time)}%`,
                                width: `${percentOf(clip.end_time) - percentOf(clip.start_time)}%`,
                                backgroundColor: color,
                              }}
                              onClick={e => handleClipClick(clip, e)}
                              title={`${clip.title} (${formatTime(
                                clip.start_time
                              )} - ${formatTime(clip.end_time)})`}
                            />
                          );
                        })}
                        {lane.childClipIds.map(id => {
                          const clip = clipById.get(id)!;
                          return (
                            <div
                              key={`c${id}`}
                              className={`${styles.timelineClip} ${styles.childTick} ${
                                selectedClip?.id === id ? styles.selectedClip : ""
                              }`}
                              style={{
                                left: `${percentOf(clip.start_time)}%`,
                                width: `${percentOf(clip.end_time) - percentOf(clip.start_time)}%`,
                                borderColor: color,
                              }}
                              onClick={e => handleClipClick(clip, e)}
                              title={`${clip.title} (${formatTime(
                                clip.start_time
                              )} - ${formatTime(clip.end_time)})`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {region && videoDuration > 0 && (
                <div
                  className={styles.markedOverlay}
                  style={acrossTrack(region.start, region.end)}
                  aria-hidden="true"
                />
              )}
              {videoDuration > 0 && (
                <div
                  className={styles.playheadOverlay}
                  style={acrossTrack(currentTime, currentTime)}
                  aria-hidden="true"
                />
              )}
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
};
