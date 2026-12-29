import type { ClipStatus } from "../../types/global";

export const DONATION_URL = "https://ko-fi.com/kauredo";
export const GITHUB_URL =
  "https://github.com/kauredo/basketball-video-analyzer";
export const STATS_APP_URL =
  "https://www.basketballstatsapp.com/?utm_source=basketballvideoanalyzer&utm_medium=app&utm_campaign=stats";
export const DONATION_NUDGE_THRESHOLD = 25;

/** A category with no colour of its own: a neutral that reads as unset, not as a real category. */
export const DEFAULT_CATEGORY_COLOR = "#7F7F7F";

/**
 * The review states a clip can carry, in the order every control lists them:
 * Keep, Review, Discard. Discard is still stored as "cut".
 */
export const CLIP_STATUSES: ClipStatus[] = ["keep", "review", "cut"];

/** The glyph drawn before a status word. Discard is a circle with a bar, never a cross. */
export const STATUS_GLYPH: Record<ClipStatus, string> = { keep: "✓", review: "?", cut: "⊘" };

/** i18n key for a status label: "keep" becomes app.clips.table.statusKeep. */
export const statusLabelKey = (status: ClipStatus): string =>
  `app.clips.table.status${status[0].toUpperCase()}${status.slice(1)}`;
