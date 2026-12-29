// What `ffmpeg -i` says about a file, and whether the app's player
// (Chromium in Electron 45) can open it as it is.

export interface ProbedVideo {
  /** ffmpeg's demuxer names, e.g. "mov,mp4,m4a,3gp,3g2,mj2" or "mpegts". */
  container: string;
  durationSeconds: number | null;
  /** Codec of the first video stream, cover art excluded. */
  video: string | null;
  /** Codec of the first audio stream. */
  audio: string | null;
  /** Size of the first video stream as the player shows it, after any rotation. */
  width: number | null;
  height: number | null;
}

export type PlayablePlan =
  | { kind: "plays" }
  | { kind: "convert"; video: "copy" | "encode"; audio: "copy" | "encode" | "none" }
  | { kind: "no-video" };

const PLAYER_CONTAINERS = ["mov", "matroska"];
const PLAYER_VIDEO = ["h264", "hevc", "vp8", "vp9", "av1"];
const PLAYER_AUDIO = ["aac", "mp3", "opus", "vorbis", "flac"];
// Codecs the copy keeps as they are. The copy is always an MP4.
const MP4_VIDEO = ["h264", "hevc", "vp9", "av1"];
const MP4_AUDIO = ["aac", "mp3", "opus", "flac"];

export const parseProbe = (stderr: string): ProbedVideo => {
  const input = /^Input #0, ([^ ]+), from /m.exec(stderr);
  const duration = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(stderr);
  const streams = stderr.split("\n").filter(line => /^\s*Stream #0:/.test(line));
  const codec = (type: string) => {
    const line = streams.find(s => s.includes(`: ${type}: `) && !s.includes("(attached pic)"));
    return line ? new RegExp(`: ${type}: ([\\w-]+)`).exec(line)?.[1] ?? null : null;
  };
  const lines = stderr.split("\n");
  const videoLine = lines.findIndex(l => /^\s*Stream #0:/.test(l) && l.includes(": Video: ") && !l.includes("(attached pic)"));
  const size = videoLine >= 0 ? /, (\d{2,5})x(\d{2,5})[\s,\[]/.exec(lines[videoLine] + " ") : null;
  // A phone video stored on its side carries a display matrix in its side data.
  const sideData = videoLine >= 0 ? lines.slice(videoLine + 1).findIndex(l => /^\s*Stream #/.test(l)) : -1;
  const own = videoLine >= 0 ? lines.slice(videoLine + 1, sideData >= 0 ? videoLine + 1 + sideData : undefined) : [];
  const rotation = own.map(l => /rotation of (-?[\d.]+) degrees/.exec(l)).find(Boolean);
  const quarterTurn = rotation ? Math.round(Math.abs(Number(rotation[1])) / 90) % 2 === 1 : false;
  const [w, h] = size ? [Number(size[1]), Number(size[2])] : [null, null];
  return {
    container: input?.[1].replace(/,$/, "") ?? "",
    durationSeconds: duration
      ? Number(duration[1]) * 3600 + Number(duration[2]) * 60 + Number(duration[3])
      : null,
    video: codec("Video"),
    audio: codec("Audio"),
    width: quarterTurn ? h : w,
    height: quarterTurn ? w : h,
  };
};

/** What a bug report says about the open video: "mov, hevc, aac, 1920x1080". */
export const describeFormat = (probe: ProbedVideo): string =>
  [
    probe.container.split(",")[0],
    probe.video ?? "no video",
    probe.audio ?? "no audio",
    probe.width && probe.height && `${probe.width}x${probe.height}`,
  ].filter(Boolean).join(", ");

/** Chromium decodes HEVC only in hardware, which it leaves off on Linux. */
export const hevcPlaysOn = (platform: string) => platform !== "linux";

/** A picked video a project already uses is not converted, so picking it opens that project. */
export const openOrConvert = async (
  file: string, projectVideos: string[], convert: (file: string) => Promise<string | null>,
) => projectVideos.includes(file) ? file : convert(file);

const playerAudio = (codec: string) => PLAYER_AUDIO.includes(codec) || codec.startsWith("pcm_");

/**
 * How to make a file the player opens. `force` is for a file the probe calls
 * playable that the player still refused, such as HEVC on a PC without a
 * hardware decoder, so its video is re-encoded.
 */
export const playablePlan = (probe: ProbedVideo, force = false, hevcPlays = true): PlayablePlan => {
  if (!probe.video) return { kind: "no-video" };
  const container = probe.container.split(",")[0];
  const noHevc = !hevcPlays && probe.video === "hevc";
  const plays = PLAYER_CONTAINERS.includes(container) && PLAYER_VIDEO.includes(probe.video) && !noHevc &&
    (probe.audio === null || playerAudio(probe.audio));
  if (plays && !force) return { kind: "plays" };
  return {
    kind: "convert",
    video: !force && !noHevc && MP4_VIDEO.includes(probe.video) ? "copy" : "encode",
    audio: probe.audio === null ? "none" : MP4_AUDIO.includes(probe.audio) ? "copy" : "encode",
  };
};

/** ffmpeg output options for a convert plan, writing an MP4. */
export const convertArgs = (
  plan: Extract<PlayablePlan, { kind: "convert" }>, videoCodec: string,
): string[] => [
  // V, not v: cover art is a video stream too, and parseProbe skips it.
  "-map", "0:V:0", "-map", "0:a:0?", "-sn", "-dn",
  ...(plan.video === "copy"
    ? ["-c:v", "copy", ...(videoCodec === "hevc" ? ["-tag:v", "hvc1"] : [])]
    // Game film doesn't need more than 1080p, and a 4K encode takes hours longer.
    : ["-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
      "-vf", "scale=-2:'min(1080,ih)'"]),
  ...(plan.audio === "copy" ? ["-c:a", "copy"] : plan.audio === "encode" ? ["-c:a", "aac", "-b:a", "160k"] : []),
  // Camera files (.mts) start at a second or so. The copy starts at zero, so
  // the player's time and ffmpeg's cut times agree.
  "-avoid_negative_ts", "make_zero",
  "-f", "mp4",
];

/** Seconds ffmpeg has written, from a "time=" progress line. */
export const progressSeconds = (line: string): number | null => {
  const match = /time=(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(line);
  return match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) : null;
};
