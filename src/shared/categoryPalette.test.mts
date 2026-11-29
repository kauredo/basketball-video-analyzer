import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CATEGORY_SWATCHES,
  DEFAULT_BASKETBALL_PRESET,
  REPALETTE,
  repaletteRows,
} from "./categoryPalette.ts";

// Stands in for the UPDATE in database.ts, including its upper(color) = ? match.
const presetTable = (rows: Array<{ name: string; color: string }>) => {
  const run = (newColor: string, name: string, oldColor: string) => {
    let changes = 0;
    for (const row of rows) {
      if (row.name === name && row.color.toUpperCase() === oldColor) {
        row.color = newColor;
        changes++;
      }
    }
    return changes;
  };
  return { rows, run };
};

const seedColor = (name: string) =>
  DEFAULT_BASKETBALL_PRESET.find(category => category.name === name)?.color;

test("a row on the original default moves to the current colour", () => {
  const table = presetTable([{ name: "Offense", color: "#FF5722" }]);
  assert.equal(repaletteRows(table.run), 1);
  assert.equal(table.rows[0].color, seedColor("Offense"));
});

test("a row on the intermediate default moves to the current colour", () => {
  const table = presetTable([{ name: "Turnovers", color: "#D926BB" }]);
  assert.equal(repaletteRows(table.run), 1);
  assert.equal(table.rows[0].color, seedColor("Turnovers"));
});

test("a lowercase stored hex still moves", () => {
  const table = presetTable([{ name: "Press", color: "#947538".toLowerCase() }]);
  assert.equal(repaletteRows(table.run), 1);
  assert.equal(table.rows[0].color, seedColor("Press"));
});

test("a colour the coach picked is left alone", () => {
  const table = presetTable([{ name: "Offense", color: "#123456" }]);
  assert.equal(repaletteRows(table.run), 0);
  assert.equal(table.rows[0].color, "#123456");
});

test("every repalette target is the colour the preset seeds", () => {
  for (const { name, from, to } of REPALETTE) {
    assert.equal(to, seedColor(name), name);
    for (const old of from) assert.equal(old, old.toUpperCase(), `${name} ${old}`);
  }
  assert.equal(REPALETTE.length, DEFAULT_BASKETBALL_PRESET.length);
});

test("the swatches are the preset colours in preset order", () => {
  assert.deepEqual(
    CATEGORY_SWATCHES.map(swatch => swatch.hex),
    DEFAULT_BASKETBALL_PRESET.map(category => category.color),
  );
});
