/** A category of the Basketball preset, seeded into category_presets on first run. */
export interface DefaultCategory {
  name: string;
  color: string;
  description: string;
  parent: string | null;
  order: number;
}

export const DEFAULT_BASKETBALL_PRESET: DefaultCategory[] = [
  { name: "Offense", color: "#9947A0", description: "Offensive plays and actions", parent: null, order: 0 },
  { name: "Pick & Roll", color: "#DF5D9F", description: "Pick and roll plays", parent: "Offense", order: 1 },
  { name: "Isolation", color: "#B477AC", description: "Isolation plays", parent: "Offense", order: 2 },
  { name: "Fast Break", color: "#776CD0", description: "Fast break opportunities", parent: "Offense", order: 3 },
  { name: "Post Up", color: "#945665", description: "Post up plays", parent: "Offense", order: 4 },

  { name: "Defense", color: "#148EF1", description: "Defensive plays and actions", parent: null, order: 5 },
  { name: "Man-to-Man", color: "#3593C9", description: "Man-to-man defense", parent: "Defense", order: 6 },
  { name: "Zone Defense", color: "#656392", description: "Zone defense", parent: "Defense", order: 7 },
  { name: "Press", color: "#0B7E8C", description: "Full or half court press", parent: "Defense", order: 8 },

  { name: "Transition", color: "#1E5CF5", description: "Transition plays", parent: null, order: 9 },

  { name: "Rebounding", color: "#73972B", description: "Rebounding situations", parent: null, order: 10 },
  { name: "Offensive Rebound", color: "#489A7B", description: "Offensive rebounds", parent: "Rebounding", order: 11 },
  { name: "Defensive Rebound", color: "#5C6F35", description: "Defensive rebounds", parent: "Rebounding", order: 12 },

  { name: "Turnovers", color: "#E05E6B", description: "Turnovers and mistakes", parent: null, order: 13 },
  { name: "Special Plays", color: "#9D810C", description: "Set plays and special situations", parent: null, order: 14 },
];

// The colour picker's swatches, one per preset colour in the same order. Every
// pair is at least CIE76 dE 25.3 apart, every colour clears 3:1 on ink #1B1813
// and paper #F6F2EA, and none sits within dE 35 of rust or dE 28 of orange and
// the greys.
export const CATEGORY_SWATCHES: Array<{ hex: string; name: string }> = [
  { hex: "#9947A0", name: "Plum" },
  { hex: "#DF5D9F", name: "Pink" },
  { hex: "#B477AC", name: "Orchid" },
  { hex: "#776CD0", name: "Violet" },
  { hex: "#945665", name: "Mauve" },
  { hex: "#148EF1", name: "Blue" },
  { hex: "#3593C9", name: "Steel blue" },
  { hex: "#656392", name: "Slate" },
  { hex: "#0B7E8C", name: "Teal" },
  { hex: "#1E5CF5", name: "Royal blue" },
  { hex: "#73972B", name: "Leaf" },
  { hex: "#489A7B", name: "Sea green" },
  { hex: "#5C6F35", name: "Olive" },
  { hex: "#E05E6B", name: "Coral" },
  { hex: "#9D810C", name: "Ochre" },
];

/**
 * Earlier defaults, uppercase, and the colour each preset row moves to. The
 * first is the original palette, the second the one this replaces.
 */
export const REPALETTE: Array<{ name: string; from: string[]; to: string }> = [
  { name: "Offense", from: ["#FF5722", "#B15F43"], to: "#9947A0" },
  { name: "Pick & Roll", from: ["#FF7043", "#A94EBC"], to: "#DF5D9F" },
  { name: "Isolation", from: ["#FF8A65", "#3B7B9B"], to: "#B477AC" },
  { name: "Fast Break", from: ["#FFAB91", "#5D7E30"], to: "#776CD0" },
  { name: "Post Up", from: ["#FFCCBC", "#BC4E85"], to: "#945665" },
  { name: "Defense", from: ["#2196F3", "#4075BF"], to: "#148EF1" },
  { name: "Man-to-Man", from: ["#42A5F5", "#1C9C71"], to: "#3593C9" },
  { name: "Zone Defense", from: ["#64B5F6", "#826BC7"], to: "#656392" },
  { name: "Press", from: ["#90CAF9", "#947538"], to: "#0B7E8C" },
  { name: "Transition", from: ["#4CAF50", "#3B9B3B"], to: "#1E5CF5" },
  { name: "Rebounding", from: ["#9C27B0", "#A144E4"], to: "#73972B" },
  { name: "Offensive Rebound", from: ["#AB47BC", "#D06125"], to: "#489A7B" },
  { name: "Defensive Rebound", from: ["#BA68C8", "#D4355D"], to: "#5C6F35" },
  { name: "Turnovers", from: ["#F44336", "#D926BB"], to: "#E05E6B" },
  { name: "Special Plays", from: ["#FFC107", "#8F8F14"], to: "#9D810C" },
];

/**
 * Recolours a Basketball preset row from `oldColor` (matched case-insensitively)
 * to `newColor` and returns how many rows changed.
 */
export type RepaletteRun = (newColor: string, categoryName: string, oldColor: string) => number;

/**
 * Moves every preset row still holding an earlier default to the current one.
 * A colour the coach picked is not in REPALETTE, so it stays.
 */
export function repaletteRows(run: RepaletteRun): number {
  let recoloured = 0;
  for (const { name, from, to } of REPALETTE) {
    for (const oldColor of from) recoloured += run(to, name, oldColor);
  }
  return recoloured;
}
