import { formatDuration, formatVideoTime } from "./format.ts";

/**
 * The title a clip gets before the coach edits it: quarter, time and
 * categories. The time is the game clock when the scoreboard was read, and
 * the time into the video otherwise.
 */
export const defaultClipTitle = (clip: {
  quarter: string | null;
  time: number | null;
  gameClock: number | null;
  categoryNames: string;
}): string => {
  const time = clip.gameClock !== null
    ? formatDuration(clip.gameClock)
    : clip.time !== null ? formatVideoTime(clip.time) : "00:00";
  return [clip.quarter, time, clip.categoryNames].filter(Boolean).join("_");
};
