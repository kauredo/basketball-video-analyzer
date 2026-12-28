const YOUTUBE_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
  "youtu.be",
]);

const VIMEO_HOSTS = new Set(["vimeo.com", "www.vimeo.com", "player.vimeo.com"]);

const youtubeVideo = (url: URL): string | null => {
  const isVideo =
    url.hostname === "youtu.be"
      ? url.pathname.length > 1
      : (url.pathname === "/watch" && url.searchParams.has("v")) ||
        /^\/shorts\/[^/]+/.test(url.pathname);
  return isVideo ? url.href : null;
};

// The Vimeo link shapes that point at one video. Showcases and albums also
// end in a number, but it is not a video id, so they are refused.
const VIMEO_PAGE_PATHS = [
  /^\/(\d+)(?:\/([0-9a-f]+))?\/?$/i, // /ID and /ID/HASH (unlisted)
  /^\/channels\/[^/]+\/(\d+)\/?$/,
  /^\/groups\/[^/]+\/videos\/(\d+)\/?$/,
];
const VIMEO_PLAYER_PATH = /^\/video\/(\d+)\/?$/;

// yt-dlp refuses vimeo.com page links without a login but downloads the same
// video from its player URL, so every Vimeo link is rewritten to that.
// Unlisted videos carry a hash, either as a path segment or as ?h=.
const vimeoVideo = (url: URL): string | null => {
  const patterns = url.hostname === "player.vimeo.com" ? [VIMEO_PLAYER_PATH] : VIMEO_PAGE_PATHS;
  const match = patterns.map(pattern => url.pathname.match(pattern)).find(Boolean);
  if (!match) return null;
  const hash = match[2] ?? url.searchParams.get("h");
  const player = new URL(`https://player.vimeo.com/video/${match[1]}`);
  if (hash && /^[0-9a-f]+$/i.test(hash)) player.searchParams.set("h", hash);
  return player.href;
};

// The link is handed to yt-dlp as an argument, so only a YouTube or Vimeo
// video link gets through, always as https. A link without a scheme is
// accepted.
export const parseVideoLink = (value: string): string | null => {
  const text = value.trim();
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!["https:", "http:"].includes(url.protocol)) return null;
  url.protocol = "https:";
  if (YOUTUBE_HOSTS.has(url.hostname)) return youtubeVideo(url);
  if (VIMEO_HOSTS.has(url.hostname)) return vimeoVideo(url);
  return null;
};

export const downloadArgs = (options: {
  videoUrl: string; // as parseVideoLink returned it
  outputTemplate: string;
  pathFileTemplate: string;
  ffmpegPath: string;
  denoPath: string | null;
}): string[] => [
  // The person's own yt-dlp configuration must not change what an import does.
  "--ignore-config",
  // H.264 first: YouTube's best MP4 video is often AV1, which costs more to
  // decode when it is played and cut.
  // Vimeo often has only HLS streams with audio as ext=mp4, which no m4a
  // or single-file branch matches, so the last resort merges any pair.
  "-f", "bv[vcodec^=avc1]+ba[ext=m4a]/bv[vcodec^=avc1]+ba/bv[ext=mp4]+ba[ext=m4a]/bv+ba/b",
  "--merge-output-format", "mp4",
  "-o", options.outputTemplate,
  "--no-playlist",
  "--newline",
  "--print-to-file", "after_move:filepath", options.pathFileTemplate,
  // Merging video and audio needs ffmpeg, and most users have none on PATH.
  "--ffmpeg-location", options.ffmpegPath,
  // player.vimeo.com answers 403 to yt-dlp when the referer is the player link
  // itself, which is what yt-dlp sends unless told otherwise.
  ...(new URL(options.videoUrl).hostname === "player.vimeo.com"
    ? ["--referer", "https://vimeo.com/"]
    : []),
  ...(options.denoPath ? ["--js-runtimes", `deno:${options.denoPath}`] : []),
  "--",
  options.videoUrl,
];
