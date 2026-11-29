import { RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { markPhase } from "../utils/marking";
import {
  Geometry,
  followScroll,
  markZoomAction,
  markingZoom,
  scrollToTime,
  stepZoom,
  validGeometry,
} from "../utils/timelineZoom";

interface MarkZoomOptions {
  markInTime: number | null;
  markOutTime: number | null;
  currentTime: number;
  scrollRef: RefObject<HTMLDivElement>;
  /** Widths read at the moment a zoom is decided; the side panel and the presets change them. */
  measure: () => Geometry;
  /** The widths the ResizeObserver keeps, for following the playhead on every tick. */
  geometry: Geometry;
}

/**
 * The timeline's zoom: the steps the coach picks, plus zooming in on Mark In
 * and back to the earlier zoom and scroll on Mark Out or Esc.
 */
export function useMarkZoom({ markInTime, markOutTime, currentTime, scrollRef, measure, geometry }: MarkZoomOptions) {
  const [zoomLevel, setZoomLevel] = useState(1);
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
    const action = markZoomAction(prevPhaseRef.current, next, prevInRef.current, markInTime);
    prevPhaseRef.current = next;
    prevInRef.current = markInTime;
    if (action === "enter" && markInTime !== null) {
      const g = measure();
      // With the list at full width there is no track to zoom.
      if (!validGeometry(g)) return;
      // Kept from the first Z, so the coach returns to the zoom from before it.
      setAutoZoom(saved => saved ?? { prevZoom: zoomLevel, prevScroll: scrollRef.current?.scrollLeft ?? 0 });
      zoomThenScroll(markingZoom(g, zoomLevel), z => scrollToTime(measure(), z, markInTime));
    } else if (action === "exit" && autoZoom) {
      const { prevZoom, prevScroll } = autoZoom;
      setAutoZoom(null);
      zoomThenScroll(prevZoom, () => prevScroll);
    } else if (action === "recentre" && markInTime !== null) {
      zoomThenScroll(zoomLevel, z => scrollToTime(measure(), z, markInTime));
    }
  }, [markInTime, markOutTime]);

  const { duration, viewportPx, labelPx } = geometry;
  useEffect(() => {
    const el = scrollRef.current;
    if (!autoZoom || !el) return;
    const next = followScroll({ duration, viewportPx, labelPx }, zoomLevel, currentTime, el.scrollLeft);
    if (Math.abs(next - el.scrollLeft) >= 1) el.scrollLeft = next;
  }, [autoZoom, zoomLevel, currentTime, duration, viewportPx, labelPx]);

  // A zoom the coach picks wins over the automatic one.
  const zoomBy = (direction: -1 | 1) => {
    setAutoZoom(null);
    setZoomLevel(z => stepZoom(z, direction));
  };

  return { zoomLevel, autoZoom, zoomBy };
}
