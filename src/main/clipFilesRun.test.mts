import { test } from "node:test";
import assert from "node:assert/strict";
import { cutWaitingClips } from "./clipFilesRun.ts";

const setup = (count: number) => {
  const clips = new Map(Array.from({ length: count }, (_, i) => [i + 1, { id: i + 1, output_path: "" }]));
  const run = { cancelled: false, processId: null };
  const removed: string[] = [];
  const steps = {
    getClip: (id: number) => clips.get(id),
    cut: async (clip: { id: number }) => `${clip.id}.mp4`,
    save: (clip: { id: number }, file: string) => {
      const row = clips.get(clip.id);
      if (row) row.output_path = file;
      return !!row;
    },
    remove: (file: string) => void removed.push(file),
  };
  return { clips, run, removed, steps, ids: [...clips.keys()] };
};

test("gives every waiting clip its own file", async () => {
  const { clips, run, steps, ids } = setup(3);
  assert.deepEqual(await cutWaitingClips(ids, run, steps), { cut: 3, failed: 0, error: null });
  assert.deepEqual([...clips.values()].map(c => c.output_path), ["1.mp4", "2.mp4", "3.mp4"]);
});

test("a cancel stops the run and isn't counted as a failure", async () => {
  const { clips, run, steps, ids } = setup(4);
  const cut = async (clip: { id: number }) => {
    if (clip.id === 3) {
      run.cancelled = true;
      throw new Error("ERROR_CANCELLED");
    }
    return `${clip.id}.mp4`;
  };
  assert.deepEqual(await cutWaitingClips(ids, run, { ...steps, cut }), { cut: 2, failed: 0, error: null });
  assert.equal(clips.get(4)!.output_path, "");
});

test("one failure doesn't stop the rest, and the first cause is kept", async () => {
  const { run, steps, ids } = setup(4);
  const cut = async (clip: { id: number }) => {
    if (clip.id === 1 || clip.id === 3) throw new Error(`ERROR_${clip.id}`);
    return `${clip.id}.mp4`;
  };
  assert.deepEqual(await cutWaitingClips(ids, run, { ...steps, cut }), { cut: 2, failed: 2, error: "ERROR_1" });
});

test("skips clips deleted or filled since the run started", async () => {
  const { clips, run, steps, ids } = setup(3);
  clips.delete(1);
  clips.get(2)!.output_path = "merged.mp4";
  assert.deepEqual(await cutWaitingClips(ids, run, steps), { cut: 1, failed: 0, error: null });
  assert.equal(clips.get(2)!.output_path, "merged.mp4");
});

test("throws the file away when the clip changed during its cut", async () => {
  const { run, removed, steps, ids } = setup(1);
  assert.deepEqual(await cutWaitingClips(ids, run, { ...steps, save: () => false }), { cut: 0, failed: 0, error: null });
  assert.deepEqual(removed, ["1.mp4"]);
});
