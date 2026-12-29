import { test } from "node:test";
import assert from "node:assert/strict";
import { updateSupport } from "./updateSupport.ts";

test("Macs before macOS 13 stay on the version they have", () => {
  assert.equal(updateSupport("darwin", "20.6.0"), "old-macos");
  assert.equal(updateSupport("darwin", "21.6.0"), "old-macos");
  assert.equal(updateSupport("darwin", "22.0.0"), "yes");
  assert.equal(updateSupport("darwin", "27.2.0"), "yes");
});

test("Windows updates whatever its version, Linux never does", () => {
  assert.equal(updateSupport("win32", "10.0.19045"), "yes");
  assert.equal(updateSupport("linux", "6.8.0"), "no");
});
