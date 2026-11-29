import assert from "node:assert/strict";
import { test } from "node:test";
import { CHIP_INK, CHIP_PAPER, chipInk, luminance } from "./chipInk.ts";

test("light category colours take ink", () => {
  assert.equal(chipInk("#FFCCBC"), CHIP_INK); // the original Post Up
  assert.equal(chipInk("#FFC107"), CHIP_INK); // the original Special Plays
  assert.equal(chipInk("#ffffff"), CHIP_INK);
});

test("dark category colours take paper", () => {
  assert.equal(chipInk("#123456"), CHIP_PAPER);
  assert.equal(chipInk("#000"), CHIP_PAPER);
  assert.equal(chipInk("#5C6F35"), CHIP_PAPER); // Olive in the current palette
});

test("whichever it picks has at least as much contrast as the other", () => {
  const ratio = (a: string, b: string) => {
    const [x, y] = [luminance(a) as number, luminance(b) as number];
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  };
  for (const color of ["#9947A0", "#DF5D9F", "#148EF1", "#7F7F7F", "#E05E6B", "#9D810C"]) {
    const other = chipInk(color) === CHIP_INK ? CHIP_PAPER : CHIP_INK;
    assert.ok(ratio(color, chipInk(color)) >= ratio(color, other), color);
  }
});

test("shorthand and lowercase hex read the same as the long form", () => {
  assert.equal(luminance("#fff"), luminance("#FFFFFF"));
  assert.equal(chipInk("#abc"), chipInk("#AABBCC"));
});

test("a colour that is not a hex falls back to ink", () => {
  assert.equal(luminance("tomato"), null);
  assert.equal(chipInk(""), CHIP_INK);
  assert.equal(chipInk("#12345"), CHIP_INK);
});
