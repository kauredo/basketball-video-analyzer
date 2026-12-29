import { test } from "node:test";
import assert from "node:assert/strict";
import { answerPathsExist } from "./pathsExist.ts";

const known = new Set(["/v/here.mp4", "/v/gone.mp4"]);
const onDisk = (path: string) => path === "/v/here.mp4" || path === "/etc/passwd";

test("answers for the recordings of saved projects", () => {
  assert.deepEqual(answerPathsExist(["/v/here.mp4", "/v/gone.mp4"], known, onDisk),
    { "/v/here.mp4": true, "/v/gone.mp4": false });
});

test("never asks the disk about any other path", () => {
  const asked: string[] = [];
  const answer = answerPathsExist(["/etc/passwd"], known, path => { asked.push(path); return onDisk(path); });
  assert.deepEqual(answer, { "/etc/passwd": false });
  assert.deepEqual(asked, []);
});

test("skips entries that are not strings and refuses anything but a list", () => {
  assert.deepEqual(answerPathsExist([null, 4, {}, "/v/here.mp4"], known, onDisk), { "/v/here.mp4": true });
  for (const input of [undefined, null, "/v/here.mp4", { length: 1 }]) {
    assert.deepEqual(answerPathsExist(input, known, onDisk), {});
  }
});
