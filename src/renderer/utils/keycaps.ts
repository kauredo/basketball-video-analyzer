// Keycap labels for the transport and the shortcut lists. macOS shows the
// modifier glyphs, Windows and Linux spell the modifier out.

export type Modifier = "mod" | "alt" | "shift";

export const isMacPlatform = (platform: string): boolean => /^mac/i.test(platform);

const MAC_GLYPH: Record<Modifier, string> = { mod: "⌘", alt: "⌥", shift: "⇧" };
const WORD: Record<Modifier, string> = { mod: "Ctrl+", alt: "Alt+", shift: "Shift+" };

/** "⌘←" on macOS, "Ctrl+←" elsewhere. "Space" stays a word. */
export function keycapLabel(mods: Modifier[], key: string, mac: boolean): string {
  const table = mac ? MAC_GLYPH : WORD;
  return mods.map((m) => table[m]).join("") + key;
}

export const TRANSPORT_KEYS: Record<
  "play" | "back1m" | "back30s" | "back5s" | "backFrame" | "fwdFrame" | "fwd5s" | "fwd30s" | "fwd1m",
  { mods: Modifier[]; key: string }
> = {
  play: { mods: [], key: "Space" },
  back1m: { mods: ["mod"], key: "←" },
  back30s: { mods: ["alt"], key: "←" },
  back5s: { mods: [], key: "←" },
  backFrame: { mods: ["shift"], key: "←" },
  fwdFrame: { mods: ["shift"], key: "→" },
  fwd5s: { mods: [], key: "→" },
  fwd30s: { mods: ["alt"], key: "→" },
  fwd1m: { mods: ["mod"], key: "→" },
};

export interface ShortcutKey {
  mods: Modifier[];
  key: string;
}

/** The Keyboard Shortcuts list. "markIn" and "markOut" stand for the keys bound in Settings. */
export const SHORTCUT_ROWS: Array<{ keys: ShortcutKey[]; labelKey: string }> = [
  { keys: [{ mods: [], key: "Space" }], labelKey: "app.shortcuts.playPause" },
  { keys: [{ mods: [], key: "markIn" }], labelKey: "app.shortcuts.markIn" },
  { keys: [{ mods: [], key: "markOut" }], labelKey: "app.shortcuts.markOut" },
  { keys: [{ mods: [], key: "Esc" }], labelKey: "app.shortcuts.clearMarks" },
  { keys: [{ mods: [], key: "←" }, { mods: [], key: "→" }], labelKey: "app.shortcuts.seek5s" },
  { keys: [{ mods: ["alt"], key: "←" }, { mods: ["alt"], key: "→" }], labelKey: "app.shortcuts.seek30s" },
  { keys: [{ mods: ["mod"], key: "←" }, { mods: ["mod"], key: "→" }], labelKey: "app.shortcuts.seek1m" },
  { keys: [{ mods: ["shift"], key: "←" }, { mods: ["shift"], key: "→" }], labelKey: "app.shortcuts.frameStep" },
  { keys: [{ mods: [], key: "1–9" }], labelKey: "app.shortcuts.quickTag" },
  { keys: [{ mods: ["mod"], key: "1" }], labelKey: "app.shortcuts.toggleSidePanel" },
  { keys: [{ mods: ["mod"], key: "2" }], labelKey: "app.shortcuts.toggleBottomPanel" },
];
