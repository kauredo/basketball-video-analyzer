import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import {
  FIELD_KEYS,
  conflictingDigit,
  type FieldKey,
  type GrayImage,
  type Template,
  labelGlyphs,
  mergeTemplates,
  nextFrameToTeach,
  parseClock,
  parseScore,
  parseShot,
  readField,
  readFrame,
  glyphDistance,
  segmentField,
  unknownGlyphs,
} from "./scoreboardGlyphs.ts";

// 48 frames of a real bug (CDC/AAUBI vs CN Natação, 29 Nov 2026), each stored
// as its four field crops, with the values Apple Vision read from them.
const dir = new URL("./fixtures/scoreboard/", import.meta.url);
const meta = JSON.parse(readFileSync(new URL("bug-frames.json", dir), "utf8")) as {
  fields: Record<FieldKey, { w: number; h: number }>;
  frames: Array<{ role: "teach" | "test" } & Record<FieldKey, string>>;
};
const raw = gunzipSync(readFileSync(new URL("bug-frames.gray.gz", dir)));
const frameBytes = FIELD_KEYS.reduce((n, f) => n + meta.fields[f].w * meta.fields[f].h, 0);

const fieldImage = (frame: number, field: FieldKey): GrayImage => {
  let offset = frame * frameBytes;
  for (const f of FIELD_KEYS) {
    const { w, h } = meta.fields[f];
    if (f === field) return { width: w, height: h, data: new Uint8Array(raw.subarray(offset, offset + w * h)) };
    offset += w * h;
  }
  throw new Error(field);
};
const whole = (img: GrayImage) => ({ x: 0, y: 0, w: img.width, h: img.height });

const parse = (field: FieldKey, text: string | null) =>
  field === "clock" ? parseClock(text) : field === "shot" ? parseShot(text) : parseScore(text);

const learn = () => {
  const templates: Record<FieldKey, Template[]> = { home: [], away: [], clock: [], shot: [] };
  meta.frames.forEach((frame, i) => {
    if (frame.role !== "teach") return;
    for (const field of FIELD_KEYS) {
      const img = fieldImage(i, field);
      const labelled = labelGlyphs(segmentField(img, whole(img)), frame[field]);
      assert.ok(labelled, `frame ${i} ${field} "${frame[field]}" segments into the typed digits`);
      templates[field] = mergeTemplates(templates[field], labelled);
    }
  });
  return templates;
};

test("templates from the teaching frames read the test frames like Vision did", () => {
  const templates = learn();
  let right = 0, total = 0;
  const misses: string[] = [];
  meta.frames.forEach((frame, i) => {
    if (frame.role !== "test") return;
    for (const field of FIELD_KEYS) {
      const img = fieldImage(i, field);
      const text = readField(img, whole(img), templates[field]);
      total++;
      if (parse(field, text) === parse(field, frame[field])) right++;
      else misses.push(`${i} ${field}: read ${text}, expected ${frame[field]}`);
    }
  });
  assert.ok(right / total >= 0.97, `${right}/${total} right; ${misses.join("; ")}`);
});

test("a field in inverted colours reads the same", () => {
  const templates = learn();
  const i = meta.frames.findIndex(f => f.role === "test");
  for (const field of FIELD_KEYS) {
    const img = fieldImage(i, field);
    const inverted = { ...img, data: img.data.map(v => 255 - v) };
    assert.equal(readField(inverted, whole(inverted), templates[field]), readField(img, whole(img), templates[field]));
  }
});

test("a box inside a larger image reads only what it covers", () => {
  const templates = learn();
  const img = fieldImage(meta.frames.findIndex(f => f.role === "test"), "shot");
  const big: GrayImage = { width: img.width + 40, height: img.height + 20, data: new Uint8Array((img.width + 40) * (img.height + 20)) };
  big.data.fill(img.data[0]);
  for (let y = 0; y < img.height; y++) big.data.set(img.data.subarray(y * img.width, (y + 1) * img.width), (y + 10) * big.width + 30);
  assert.equal(readField(big, { x: 30, y: 10, w: img.width, h: img.height }, templates.shot), readField(img, whole(img), templates.shot));
});

test("the clock's colon is a separator", () => {
  const i = meta.frames.findIndex(f => f.role === "test");
  const img = fieldImage(i, "clock");
  const glyphs = segmentField(img, whole(img));
  assert.equal(glyphs.filter(g => g.separator).length, 1);
  assert.equal(glyphs.filter(g => !g.separator).length, meta.frames[i].clock.replace(":", "").length);
});

test("a typed value with the wrong digit count is refused", () => {
  const img = fieldImage(0, "home");
  assert.equal(labelGlyphs(segmentField(img, whole(img)), "1234"), null);
  assert.equal(labelGlyphs(segmentField(img, whole(img)), "abc"), null);
});

// What a coach types for a field: the shot clock shows 07, not 7.
const shown = (field: FieldKey, text: string) => (field === "shot" && text.length === 1 ? `0${text}` : text);

test("a coach teaching the frames it asks about ends up reading every frame", () => {
  const glyphs = meta.frames.map((_, i) =>
    Object.fromEntries(FIELD_KEYS.map(f => [f, segmentField(fieldImage(i, f), whole(fieldImage(i, f)))])) as Record<FieldKey, ReturnType<typeof segmentField>>);
  const templates: Record<FieldKey, Template[]> = { home: [], away: [], clock: [], shot: [] };
  const skipped = new Set<number>();
  let asked = 0;
  for (;;) {
    const unknown = glyphs.map(g => FIELD_KEYS.reduce((n, f) => n + unknownGlyphs(g[f], templates[f]), 0));
    const next = nextFrameToTeach(unknown, skipped);
    if (next === null) break;
    asked++;
    assert.ok(asked <= 20, "converges");
    const frame = meta.frames[next];
    const labelled = FIELD_KEYS.map(f => labelGlyphs(glyphs[next][f], shown(f, frame[f])));
    if (labelled.some(l => l === null)) {
      skipped.add(next); // the coach would see a mismatch and skip
      continue;
    }
    FIELD_KEYS.forEach((f, k) => (templates[f] = mergeTemplates(templates[f], labelled[k]!)));
  }
  let right = 0, total = 0;
  meta.frames.forEach((frame, i) => {
    for (const f of FIELD_KEYS) {
      total++;
      if (parse(f, readField(fieldImage(i, f), whole(fieldImage(i, f)), templates[f])) === parse(f, frame[f])) right++;
    }
  });
  assert.ok(right / total >= 0.97, `${right}/${total} after teaching ${asked} frames`);
});

test("a skipped frame is never asked again, and nothing unknown means done", () => {
  assert.equal(nextFrameToTeach([2, 3], new Set([1])), 0);
  assert.equal(nextFrameToTeach([2, 3], new Set([0, 1])), null);
  assert.equal(nextFrameToTeach([0, 0], new Set()), null);
});

test("clock text", () => {
  assert.equal(parseClock("6:55"), 415);
  assert.equal(parseClock("10:00"), 600);
  assert.equal(parseClock("9:3"), 9);
  assert.equal(parseClock("655"), 415);
  assert.equal(parseClock("1000"), 600);
  assert.equal(parseClock("42"), 42);
  assert.equal(parseClock("6:75"), null);
  assert.equal(parseClock("1:2:3"), null);
  assert.equal(parseClock(null), null);
});

test("shot clock and score text", () => {
  assert.equal(parseShot("23"), 23);
  assert.equal(parseShot("4:2"), 4);
  assert.equal(parseShot("123"), null);
  assert.equal(parseScore("107"), 107);
  assert.equal(parseScore("1:0"), null);
});

test("readFrame reads each drawn field and leaves the rest null", () => {
  const templates = learn();
  const i = meta.frames.findIndex(f => f.role === "test");
  const img = fieldImage(i, "home");
  assert.deepEqual(readFrame(img, { home: whole(img) }, templates), {
    home: parseScore(meta.frames[i].home), away: null, clock: null, shot: null,
  });
});

test("a glyph is at distance 0 from itself and far from a different digit", () => {
  const img = fieldImage(0, "clock");
  const glyphs = segmentField(img, whole(img)).filter(g => !g.separator);
  assert.ok(glyphDistance(glyphs[0], glyphs[0]) < 1e-9);
  const digits = meta.frames[0].clock.replace(":", "");
  const other = glyphs.findIndex((_, i) => digits[i] !== digits[0]);
  assert.ok(glyphDistance(glyphs[0], glyphs[other]) > 0.06);
});

test("nothing taught or nothing close leaves the field unread", () => {
  const img = fieldImage(0, "home");
  assert.equal(readField(img, whole(img), []), null);
  const far = [{ label: "1", aspect: 5, bitmap: new Array(216).fill(0) }];
  assert.equal(readField(img, whole(img), far), null);
});

// Blocks standing in for digits: white on black, 60 px high like the real bug.
const drawn = (rects: Array<[number, number, number, number]>): GrayImage => {
  const width = 80, height = 60;
  const data = new Uint8Array(width * height);
  for (const [x, y, w, h] of rects) for (let yy = y; yy < y + h; yy++) data.fill(230, yy * width + x, yy * width + x + w);
  return { width, height, data };
};

test("a decimal point on the baseline is a separator; a speck above it is noise", () => {
  const img = drawn([[10, 15, 14, 30], [30, 40, 5, 5], [42, 15, 14, 30], [62, 25, 3, 3]]);
  assert.deepEqual(segmentField(img, whole(img)).map(g => g.separator), [false, true, false]);
});

test("a blank field is typed empty and teaches nothing", () => {
  const img = drawn([]);
  assert.deepEqual(labelGlyphs(segmentField(img, whole(img)), ""), []);
  assert.equal(labelGlyphs(segmentField(img, whole(img)), "7"), null);
});

test("a digit typed as a different number than the same shape taught before is a conflict", () => {
  // Frame 39 shows 56; Vision read the home score as 57 for that whole stretch of Q4.
  const glyphsOf = (home: string) => {
    const img = fieldImage(meta.frames.findIndex(f => f.home === home), "home");
    return segmentField(img, whole(img));
  };
  const taught = labelGlyphs(glyphsOf("46"), "46")!;
  assert.deepEqual(conflictingDigit(taught, labelGlyphs(glyphsOf("56"), "57")!), { typed: "7", known: "6" });
  assert.equal(conflictingDigit(taught, labelGlyphs(glyphsOf("56"), "56")!), null);
});

test("a 5 known from the tens place, typed as a 6 in the units place, is a conflict", () => {
  const away = (i: number) => segmentField(fieldImage(i, "away"), whole(fieldImage(i, "away")));
  const taught = labelGlyphs(away(1), meta.frames[1].away)!; // 54
  assert.equal(meta.frames[29].away, "35");
  assert.deepEqual(conflictingDigit(taught, labelGlyphs(away(29), "36")!), { typed: "6", known: "5" });
});

test("no frame of the real bug, typed right, conflicts with the teaching frames", () => {
  const templates = learn();
  meta.frames.forEach((frame, i) => {
    for (const field of FIELD_KEYS) {
      const img = fieldImage(i, field);
      const labelled = labelGlyphs(segmentField(img, whole(img)), shown(field, frame[field]));
      assert.ok(labelled, `frame ${i} ${field}`);
      assert.equal(conflictingDigit(templates[field], labelled), null, `frame ${i} ${field}`);
    }
  });
});

test("a blank box with only compression noise in it has no glyphs", () => {
  // A blank shot clock at halftime on a Stramatel bug: 30 to 38 grey, which Otsu still splits in two.
  const data = new Uint8Array(gunzipSync(readFileSync(new URL("blank-shot-92x119.gray.gz", dir))));
  const img = { width: 92, height: 119, data };
  assert.deepEqual(segmentField(img, whole(img)), []);
  assert.deepEqual(labelGlyphs(segmentField(img, whole(img)), ""), []);
});

test("a clock digit only the other clock was taught is read from that clock's", () => {
  // The second game's teaching frames never showed a 3 or a 5 on the shot clock;
  // its game clock, in the same font, had both. Without them the shot clock read
  // a missing digit as the nearest one it knew, or not at all.
  const templates = learn();
  let right = 0, total = 0;
  meta.frames.forEach((frame, i) => {
    if (frame.role !== "test") return;
    for (const digit of new Set(shown("shot", frame.shot))) {
      const without = { ...templates, shot: templates.shot.filter(t => t.label !== digit) };
      if (!without.clock.some(t => t.label === digit)) continue;
      const img = fieldImage(i, "shot");
      total++;
      if (readFrame(img, { shot: whole(img) }, without).shot === parseShot(frame.shot)) right++;
    }
  });
  assert.ok(total >= 10 && right / total >= 0.9, `${right}/${total}`);
});
