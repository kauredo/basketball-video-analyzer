import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { type FieldKey, FIELD_KEYS } from "../../shared/scoreboardGlyphs";
import { type FieldBoxes, type NormBox, boxesCentre, drawnFields } from "../../shared/scoreboardLayout";
import { type Periods, periodLabel } from "../../shared/scoreboardTimeline";
import { explainError } from "../utils/errors";
import styles from "../styles/ScoreboardReader.module.css";

export interface BoxesSettings {
  boxes: FieldBoxes;
  teams: { home: string; away: string };
  periods: Periods;
  firstPeriod: number;
}

interface ScoreboardBoxesProps {
  projectId: number;
  projectVideoId: number | undefined;
  startTime: number;
  settings: BoxesSettings;
  onChange: (settings: BoxesSettings) => void;
  onError: (message: string | null) => void;
  onCancel: () => void;
  onNext: () => void;
}

type Point = { x: number; y: number };
const boxFrom = (a: Point, b: Point): NormBox => ({
  x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y),
});
const ZOOM_STEPS = [1, 2, 4];
const shown = (b: NormBox) => ({ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` });

/** Step 1: a frame of the video, a box drawn around each field, team names and periods. */
export const ScoreboardBoxes: React.FC<ScoreboardBoxesProps> = ({
  projectId, projectVideoId, startTime, settings, onChange, onError, onCancel, onNext,
}) => {
  const { t } = useTranslation();
  const { boxes, teams, periods, firstPeriod } = settings;
  const [frame, setFrame] = useState<{ dataUrl: string; time: number; width: number; height: number } | null>(null);
  const [activeField, setActiveField] = useState<FieldKey>(() => FIELD_KEYS.find(key => !boxes[key]) ?? "home");
  const [dragBox, setDragBox] = useState<NormBox | null>(null);
  const dragStart = useRef<Point | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const shownZoom = useRef(zoom);

  // Drawing a box moves the picked field on to an undrawn one, and that mustn't scroll the view.
  useLayoutEffect(() => {
    const view = viewportRef.current;
    const active = boxes[activeField];
    const zoomed = shownZoom.current !== zoom;
    shownZoom.current = zoom;
    if (!view || (!zoomed && !active)) return;
    const centre = boxesCentre(active ? { [activeField]: active } : boxes);
    view.scrollLeft = centre.x * view.scrollWidth - view.clientWidth / 2;
    view.scrollTop = centre.y * view.scrollHeight - view.clientHeight / 2;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, activeField]);

  const fetchFrame = useCallback(async (time: number) => {
    if (projectVideoId === undefined) return;
    onError(null);
    try {
      setFrame(await window.electronAPI.getScoreboardFrame(projectId, projectVideoId, time));
    } catch (err) {
      onError(explainError(t("app.scoreboard.errors.frame"), err));
    }
  }, [projectId, projectVideoId, onError, t]);

  useEffect(() => {
    void fetchFrame(Math.max(0, startTime));
    // The playhead when the step opened; later frames come from the button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchFrame]);

  const pointAt = (event: React.PointerEvent): Point => {
    const rect = frameRef.current!.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    };
  };
  const onPointerDown = (event: React.PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = pointAt(event);
    setDragBox(null);
  };
  const onPointerMove = (event: React.PointerEvent) => {
    if (dragStart.current) setDragBox(boxFrom(dragStart.current, pointAt(event)));
  };
  const onPointerUp = (event: React.PointerEvent) => {
    if (!dragStart.current) return;
    const box = boxFrom(dragStart.current, pointAt(event));
    dragStart.current = null;
    setDragBox(null);
    if (box.w < 0.005 || box.h < 0.005) return;
    const next = { ...boxes, [activeField]: box };
    onChange({ ...settings, boxes: next });
    const following = FIELD_KEYS.find(key => !next[key]);
    if (following) setActiveField(following);
  };
  const clearBox = (key: FieldKey) => {
    const next = { ...boxes };
    delete next[key];
    onChange({ ...settings, boxes: next });
    setActiveField(key);
  };

  const frameRatio = frame ? { aspectRatio: `${frame.width} / ${frame.height}` } : undefined;
  const fieldLabel = (key: FieldKey) => t(`app.scoreboard.fields.${key}`);
  const ready = Boolean(boxes.home && boxes.away && teams.home.trim() && teams.away.trim());

  return (
    <>
      <p className={styles.intro}>{t("app.scoreboard.boxes.intro")}</p>
      <div className={styles.fieldPicker} role="radiogroup" aria-label={t("app.scoreboard.boxes.fieldGroup")}>
        {FIELD_KEYS.map(key => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={activeField === key}
            className={`${styles.fieldChip} ${activeField === key ? styles.fieldChipActive : ""}`}
            onClick={() => setActiveField(key)}
          >
            <span className={boxes[key] ? styles.dotDone : styles.dot} aria-hidden="true" />
            {fieldLabel(key)}
            {(key === "clock" || key === "shot") && <span className={styles.optional}>{t("app.scoreboard.boxes.optional")}</span>}
          </button>
        ))}
      </div>
      <div ref={viewportRef} className={styles.frameViewport} style={frameRatio} data-zoomed={zoom > 1}>
        <div
          ref={frameRef}
          className={styles.frame}
          style={{ ...frameRatio, width: `${zoom * 100}%` }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          aria-label={t("app.scoreboard.boxes.frameLabel", { field: fieldLabel(activeField) })}
          role="img"
        >
          {frame ? <img src={frame.dataUrl} alt="" draggable={false} /> : <div className={styles.framePlaceholder}>{t("app.scoreboard.loading")}</div>}
          {drawnFields(boxes).map(key => (
            <div key={key} className={`${styles.box} ${key === activeField ? styles.boxActive : ""}`} style={shown(boxes[key]!)}>
              {key === activeField && <span>{fieldLabel(key)}</span>}
            </div>
          ))}
          {dragBox && <div className={`${styles.box} ${styles.boxActive}`} style={shown(dragBox)} />}
        </div>
      </div>
      <div className={styles.frameTools}>
        <div className={styles.zoom} role="radiogroup" aria-label={t("app.scoreboard.boxes.zoom")}>
          <span aria-hidden="true">{t("app.scoreboard.boxes.zoom")}</span>
          {ZOOM_STEPS.map(n => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={zoom === n}
              className={`${styles.fieldChip} ${zoom === n ? styles.fieldChipActive : ""}`}
              onClick={() => setZoom(n)}
              disabled={!frame}
            >
              {n}×
            </button>
          ))}
        </div>
        <button type="button" className={styles.linkButton} onClick={() => void fetchFrame((frame?.time ?? startTime) + 30)}>
          {t("app.scoreboard.boxes.otherFrame")}
        </button>
        {boxes[activeField] && (
          <button type="button" className={styles.linkButton} onClick={() => clearBox(activeField)}>
            {t("app.scoreboard.boxes.clear", { field: fieldLabel(activeField) })}
          </button>
        )}
        <span className={styles.hint}>{t("app.scoreboard.boxes.fixedHint")}</span>
      </div>
      <div className={styles.settings}>
        <label>
          {t("app.scoreboard.boxes.homeTeam")}
          <input value={teams.home} maxLength={40} onChange={e => onChange({ ...settings, teams: { ...teams, home: e.target.value } })} />
        </label>
        <label>
          {t("app.scoreboard.boxes.awayTeam")}
          <input value={teams.away} maxLength={40} onChange={e => onChange({ ...settings, teams: { ...teams, away: e.target.value } })} />
        </label>
        <label>
          {t("app.scoreboard.boxes.periods")}
          <select
            value={periods}
            onChange={e => {
              const next = e.target.value as Periods;
              onChange({ ...settings, periods: next, firstPeriod: next === "halves" ? Math.min(firstPeriod, 2) : firstPeriod });
            }}
          >
            <option value="quarters">{t("app.scoreboard.boxes.quarters")}</option>
            <option value="halves">{t("app.scoreboard.boxes.halves")}</option>
          </select>
        </label>
        <label>
          {t("app.scoreboard.boxes.firstPeriod")}
          <select value={firstPeriod} onChange={e => onChange({ ...settings, firstPeriod: Number(e.target.value) })}>
            {(periods === "quarters" ? [1, 2, 3, 4] : [1, 2]).map(n => (
              <option key={n} value={n}>{periodLabel(n, periods)}</option>
            ))}
          </select>
        </label>
      </div>
      <div className={styles.actions}>
        <button type="button" className={styles.cancelButton} onClick={onCancel}>{t("app.buttons.cancel")}</button>
        <button type="button" className={styles.primaryButton} onClick={onNext} disabled={!ready}>
          {t("app.scoreboard.boxes.next")}
        </button>
      </div>
    </>
  );
};
