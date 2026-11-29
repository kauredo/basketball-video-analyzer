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

const linear = (hex: string) =>
  [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
const luminance = (hex: string) => {
  const [r, g, b] = linear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const lab = (hex: string) => {
  const [r, g, b] = linear(hex);
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const deltaE = (a: string, b: string) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));

test("every swatch clears 3:1 on ink and paper and keeps clear of the accents", () => {
  for (const { hex, name } of CATEGORY_SWATCHES) {
    assert.ok(contrast(hex, "#1B1813") >= 3, `${name} on ink`);
    assert.ok(contrast(hex, "#F6F2EA") >= 3, `${name} on paper`);
    assert.ok(deltaE(hex, "#AD430D") >= 35, `${name} near rust`);
    assert.ok(deltaE(hex, "#FF964F") >= 28, `${name} near orange`);
    assert.ok(deltaE(hex, "#7F7F7F") >= 28, `${name} near grey`);
  }
});

test("no two swatches sit closer than CIE76 dE 25.3", () => {
  for (const [i, a] of CATEGORY_SWATCHES.entries()) {
    for (const b of CATEGORY_SWATCHES.slice(i + 1)) {
      assert.ok(Math.round(deltaE(a.hex, b.hex) * 10) / 10 >= 25.3, `${a.name} / ${b.name}`);
    }
  }
});
