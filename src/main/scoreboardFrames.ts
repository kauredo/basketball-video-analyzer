import type { Box } from "../shared/scoreboardGlyphs.ts";

/** The ffmpeg filter that crops the score bug region to 8-bit gray. */
export const cropFilter = (region: Box): string =>
  `crop=${region.w}:${region.h}:${region.x}:${region.y},format=gray`;

/** How often the bug is read; the readings' times assume it. */
export const SAMPLES_PER_SECOND = 2;

/** The same crop, sampled SAMPLES_PER_SECOND frames a second. */
export const sampleFilter = (region: Box): string => `fps=${SAMPLES_PER_SECOND},${cropFilter(region)}`;

/** Cuts ffmpeg's rawvideo stdout, which arrives in chunks of any size, into whole frames. */
export class RawFrames {
  private pending: Buffer = Buffer.alloc(0);
  private readonly frameBytes: number;

  constructor(frameBytes: number) {
    this.frameBytes = frameBytes;
    if (!Number.isSafeInteger(frameBytes) || frameBytes < 1) throw new Error("frameBytes");
  }

  push(chunk: Buffer): Uint8Array[] {
    const data = this.pending.length ? Buffer.concat([this.pending, chunk]) : chunk;
    const frames: Uint8Array[] = [];
    let offset = 0;
    while (data.length - offset >= this.frameBytes) {
      frames.push(new Uint8Array(data.subarray(offset, offset + this.frameBytes)));
      offset += this.frameBytes;
    }
    this.pending = Buffer.from(data.subarray(offset));
    return frames;
  }
}

/** Frames per video for `count` crops over `videos` videos; at least one each, never more than `count` in all. */
export const cropsPerVideo = (count: number, videos: number): number =>
  videos > 0 ? Math.max(1, Math.floor(count / videos)) : 0;

// The first and last minutes of a recording are often warm-ups or a blank bug.
const CROP_MARGIN = 0.05;

/** Times spread evenly over a video, away from its first and last 5%, on the half seconds a read samples. */
export const cropTimes = (duration: number, count: number): number[] =>
  Array.from({ length: count }, (_, k) => {
    const t = duration * (CROP_MARGIN + ((1 - 2 * CROP_MARGIN) * (k + 0.5)) / count);
    return Math.round(t * SAMPLES_PER_SECOND) / SAMPLES_PER_SECOND;
  });
