// Toast timing, kept free of React so it can be tested.

export type ToastType = "success" | "error" | "info" | "warning";

/** Success, warning and info leave after this; errors stay until closed. */
export const AUTO_DISMISS_MS = 4000;
const EXIT_MS = 200;

/**
 * Milliseconds before a toast starts to leave, or null to keep it until the
 * coach closes it. A caller's duration wins, and 0 means keep it.
 */
export function dismissDelay(type: ToastType, duration?: number): number | null {
  if (duration !== undefined) return duration > 0 ? duration : null;
  return type === "error" ? null : AUTO_DISMISS_MS;
}

/** How long the exit animation runs before the toast is removed. */
export function exitDelay(reduceMotion: boolean): number {
  return reduceMotion ? 0 : EXIT_MS;
}
