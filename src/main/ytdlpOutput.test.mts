import { test } from "node:test";
import assert from "node:assert/strict";
import { LineBuffer, progressPercent, lastPrintedPath, templateLiteral, downloadOutcome, isOutdatedError } from "./ytdlpOutput.ts";

test("LineBuffer keeps a split line until it is complete", () => {
  const buffer = new LineBuffer();
  assert.deepEqual(buffer.push("[download]  12."), []);
  assert.deepEqual(buffer.push("5% of 10MiB\r\n[download]  2"), ["[download]  12.5% of 10MiB"]);
  assert.deepEqual(buffer.push("0.0% of 10MiB\n"), ["[download]  20.0% of 10MiB"]);
});

test("progressPercent reads download lines only", () => {
  assert.equal(progressPercent("[download]  42.3% of ~ 12.00MiB at 1.00MiB/s ETA 00:10"), 42.3);
  assert.equal(progressPercent("[download] 100% of 12.00MiB"), 100);
  assert.equal(progressPercent("[download] Destination: /x/50% off.mp4"), null);
  assert.equal(progressPercent("[Merger] Merging formats into \"a.mp4\""), null);
});

test("lastPrintedPath takes the last non-empty line", () => {
  assert.equal(lastPrintedPath("/d/Jogo Ação.mp4\n"), "/d/Jogo Ação.mp4");
  assert.equal(lastPrintedPath("/d/a.mp4\r\n/d/b.mp4\r\n\r\n"), "/d/b.mp4");
  assert.equal(lastPrintedPath(""), null);
});

test("downloadOutcome puts cancel first, then failure, then the file", () => {
  const ok = { cancelled: false, failed: false, filePath: "/d/a.mp4", fileExists: true };
  assert.deepEqual(downloadOutcome(ok), { filePath: "/d/a.mp4" });
  assert.equal(downloadOutcome({ ...ok, cancelled: true }), "cancelled");
  assert.equal(downloadOutcome({ ...ok, cancelled: true, failed: true }), "cancelled");
  assert.equal(downloadOutcome({ ...ok, failed: true }), "failed");
  assert.equal(downloadOutcome({ ...ok, filePath: null }), "failed");
  assert.equal(downloadOutcome({ ...ok, fileExists: false }), "failed");
});

test("templateLiteral doubles percent signs", () => {
  assert.equal(templateLiteral("/tmp/100%/x.txt"), "/tmp/100%%/x.txt");
});

test("tells an out-of-date yt-dlp from a network or video failure", () => {
  const report =
    "please report this issue on  https://github.com/yt-dlp/yt-dlp/issues?q= , filling out the appropriate issue template. Confirm you are on the latest version using  yt-dlp -U";
  assert.ok(isOutdatedError(`ERROR: [vimeo] 1: Got HTTP Error 403 when using impersonate target "chrome-152:windows-10"; ${report}`));
  assert.ok(isOutdatedError(`ERROR: [youtube] x: An extractor error has occurred. (caused by KeyError('id')); ${report}`));
  for (const line of [
    `ERROR: [youtube] x: Unable to download API page: refused (caused by ProxyError('refused')); ${report}`,
    `ERROR: [youtube] x: Unable to download API page: timed out (caused by TransportError('timed out')); ${report}`,
    `WARNING: [youtube] x: Some formats may be missing; ${report}`,
    "ERROR: [youtube] x: Private video. If the owner of this video has granted you access, please sign in.",
    "ERROR: [vimeo] 1: Unable to download webpage: HTTP Error 404: Not Found (caused by <HTTPError 404: Not Found>)",
  ]) {
    assert.ok(!isOutdatedError(line), line);
  }
});
