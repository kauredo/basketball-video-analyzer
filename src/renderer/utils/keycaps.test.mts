import assert from "node:assert/strict";
import { test } from "node:test";
import { isMacPlatform, keycapLabel, TRANSPORT_KEYS } from "./keycaps.ts";

const label = (name: keyof typeof TRANSPORT_KEYS, mac: boolean) =>
  keycapLabel(TRANSPORT_KEYS[name].mods, TRANSPORT_KEYS[name].key, mac);

test("transport keycaps on macOS use the modifier glyphs", () => {
  assert.deepEqual(
    (["play", "back1m", "back30s", "back5s", "backFrame", "fwdFrame", "fwd5s", "fwd30s", "fwd1m"] as const).map((k) =>
      label(k, true),
    ),
    ["Space", "⌘←", "⌥←", "←", "⇧←", "⇧→", "→", "⌥→", "⌘→"],
  );
});

test("transport keycaps off macOS spell the modifier out", () => {
  assert.deepEqual(
    (["play", "back1m", "back30s", "back5s", "backFrame", "fwdFrame", "fwd5s", "fwd30s", "fwd1m"] as const).map((k) =>
      label(k, false),
    ),
    ["Space", "Ctrl+←", "Alt+←", "←", "Shift+←", "Shift+→", "→", "Alt+→", "Ctrl+→"],
  );
});

test("several modifiers keep their order", () => {
  assert.equal(keycapLabel(["mod", "shift"], "Z", true), "⌘⇧Z");
  assert.equal(keycapLabel(["mod", "shift"], "Z", false), "Ctrl+Shift+Z");
});

test("isMacPlatform", () => {
  assert.equal(isMacPlatform("MacIntel"), true);
  assert.equal(isMacPlatform("Win32"), false);
  assert.equal(isMacPlatform("Linux x86_64"), false);
});
