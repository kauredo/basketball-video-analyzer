import assert from "node:assert/strict";
import { test } from "node:test";
import { isMacPlatform, keycapLabel, SHORTCUT_ROWS, TRANSPORT_KEYS } from "./keycaps.ts";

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

const rowLabels = (mac: boolean) =>
  SHORTCUT_ROWS.map((row) => row.keys.map((k) => keycapLabel(k.mods, k.key, mac)).join(" "));

test("shortcut rows keep the list's order and descriptions", () => {
  assert.equal(SHORTCUT_ROWS.length, 11);
  assert.deepEqual(
    SHORTCUT_ROWS.map((row) => row.labelKey),
    [
      "app.shortcuts.playPause",
      "app.shortcuts.markIn",
      "app.shortcuts.markOut",
      "app.shortcuts.clearMarks",
      "app.shortcuts.seek5s",
      "app.shortcuts.seek30s",
      "app.shortcuts.seek1m",
      "app.shortcuts.frameStep",
      "app.shortcuts.quickTag",
      "app.shortcuts.toggleSidePanel",
      "app.shortcuts.toggleBottomPanel",
    ],
  );
});

test("shortcut rows on macOS", () => {
  assert.deepEqual(rowLabels(true), [
    "Space", "markIn", "markOut", "Esc", "← →", "⌥← ⌥→", "⌘← ⌘→", "⇧← ⇧→", "1–9", "⌘1", "⌘2",
  ]);
});

test("shortcut rows on Windows", () => {
  assert.deepEqual(rowLabels(false), [
    "Space", "markIn", "markOut", "Esc", "← →", "Alt+← Alt+→", "Ctrl+← Ctrl+→", "Shift+← Shift+→", "1–9", "Ctrl+1", "Ctrl+2",
  ]);
});
