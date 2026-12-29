import { test } from "node:test";
import assert from "node:assert/strict";
import { aboveFloor } from "./linux-floor.mjs";

// Version references as `objdump -p` prints them.
const references = (...versions: string[]) =>
  ["Version References:", "  required from libm.so.6:", ...versions.map(v => `    0x06969188 0x00 05 ${v}`)].join("\n");

test("the arm64 SQLite build from 1.20.0 is above the floor", () => {
  assert.deepEqual(aboveFloor(references("GLIBC_2.17", "GLIBC_2.38", "GLIBCXX_3.4.29")), ["GLIBC_2.38", "GLIBCXX_3.4.29"]);
});

test("what Ubuntu 20.04 has passes, and versions compare as numbers", () => {
  assert.deepEqual(aboveFloor(references("GLIBC_2.31", "GLIBC_2.4", "GLIBC_2.2.5", "GLIBCXX_3.4.28", "GLIBCXX_3.4.9")), []);
});

test("the relative relocation format from glibc 2.36 is above the floor", () => {
  assert.deepEqual(aboveFloor(references("GLIBC_2.17", "GLIBC_ABI_DT_RELR")), ["GLIBC_ABI_DT_RELR"]);
});

test("a static binary has no version references", () => {
  assert.deepEqual(aboveFloor("Program Header:\n    LOAD off 0x0"), []);
});
