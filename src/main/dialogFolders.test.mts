import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createDialogFolders } from "./dialogFolders.ts";

const scratch = () => fs.mkdtempSync(path.join(os.tmpdir(), "dialog-folders-"));

test("each dialog gets its own folder back, after a restart too", () => {
  const dir = scratch();
  const games = path.join(dir, "games");
  fs.mkdirSync(games);
  const file = path.join(dir, "folders.json");
  const folders = createDialogFolders(file);
  assert.equal(folders.get("video"), undefined);
  folders.remember("video", games);
  folders.remember("export", dir);
  const next = createDialogFolders(file);
  assert.equal(next.get("video"), games);
  assert.equal(next.get("export"), dir);
  assert.equal(next.get("share"), undefined);
});

test("a folder that is gone and a damaged file count as nothing remembered", () => {
  const dir = scratch();
  const file = path.join(dir, "folders.json");
  const folders = createDialogFolders(file);
  folders.remember("video", path.join(dir, "unplugged"));
  assert.equal(folders.get("video"), undefined);
  for (const damaged of ["{", "null", '{"video":5}']) {
    fs.writeFileSync(file, damaged);
    assert.equal(folders.get("video"), undefined, damaged);
  }
  folders.remember("video", dir);
  assert.equal(folders.get("video"), dir);
});

test("failing to write does not stop the pick", () => {
  createDialogFolders(path.join(scratch(), "missing", "folders.json")).remember("video", os.tmpdir());
});
