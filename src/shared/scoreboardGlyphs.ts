// Reads the digits of a score bug by template matching. Every function works on
// one field (a score, the game clock or the shot clock), because a bug can use
// a different font and colours for each.

export type FieldKey = "home" | "away" | "clock" | "shot";
export const FIELD_KEYS: FieldKey[] = ["home", "away", "clock", "shot"];

export interface GrayImage { width: number; height: number; data: Uint8Array }
export interface Box { x: number; y: number; w: number; h: number }
export interface Glyph { bitmap: number[]; aspect: number; separator: boolean }
export interface Template { label: string; bitmap: number[]; aspect: number }

export const GLYPH_W = 12;
export const GLYPH_H = 18;

// Tuned against the fixture in fixtures/scoreboard, where one digit varies by
// up to 0.13 between frames and the closest two digits (6 and 8) are 0.064
// apart. A glyph within KNOWN_DISTANCE of a template needs no teaching; reading
// takes the nearest template up to MATCH_DISTANCE and otherwise leaves the
// field unread.
const KNOWN_DISTANCE = 0.06;
const MATCH_DISTANCE = 0.13;
const SAME_TEMPLATE = 0.02;
// A blank box still has compression noise, which Otsu splits in two: 8 to 18
// levels on a blank Stramatel shot clock, against 90 for its dim digits.
const MIN_CONTRAST = 40;

const otsu = (histogram: ArrayLike<number>, total: number): number => {
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * histogram[i];
  let sumBelow = 0, below = 0, best = 0, threshold = 127;
  for (let i = 0; i < 256; i++) {
    below += histogram[i];
    if (below === 0) continue;
    const above = total - below;
    if (above === 0) break;
    sumBelow += i * histogram[i];
    const meanBelow = sumBelow / below;
    const meanAbove = (sum - sumBelow) / above;
    const between = below * above * (meanBelow - meanAbove) ** 2;
    if (between > best) {
      best = between;
      threshold = i;
    }
  }
  return threshold;
};

const clampBox = (img: GrayImage, box: Box): Box => {
  const x = Math.max(0, Math.min(img.width, Math.round(box.x)));
  const y = Math.max(0, Math.min(img.height, Math.round(box.y)));
  return {
    x, y,
    w: Math.max(0, Math.min(img.width - x, Math.round(box.w))),
    h: Math.max(0, Math.min(img.height - y, Math.round(box.h))),
  };
};

/**
 * Text pixels of the box: whichever side of the Otsu threshold has fewer
 * pixels. `soft` keeps the anti-aliasing (0 background, 1 text), which tells
 * similar digits apart better than the hard mask does.
 */
const textMask = (img: GrayImage, box: Box): { mask: Uint8Array; soft: Float32Array } => {
  const histogram = new Uint32Array(256);
  const imgData = img.data;
  const imgWidth = img.width;
  const bw = box.w;
  const bh = box.h;
  const bx = box.x;
  const by = box.y;
  for (let y = 0; y < bh; y++) {
    const row = (by + y) * imgWidth + bx;
    for (let x = 0; x < bw; x++) histogram[imgData[row + x]]++;
  }
  const total = bw * bh;
  const threshold = otsu(histogram, total);
  let bright = 0, brightSum = 0, darkSum = 0;
  for (let i = 0; i < 256; i++) {
    const count = histogram[i];
    if (count === 0) continue;
    if (i > threshold) {
      bright += count;
      brightSum += i * count;
    } else darkSum += i * count;
  }
  const textIsBright = bright <= total - bright;
  const brightMean = bright ? brightSum / bright : 255;
  const darkMean = total - bright ? darkSum / (total - bright) : 0;
  const [bg, fg] = textIsBright ? [darkMean, brightMean] : [brightMean, darkMean];
  const invSpan = 1 / (fg - bg || 1);
  const mask = new Uint8Array(total);
  const soft = new Float32Array(total);
  let outIdx = 0;
  for (let y = 0; y < bh; y++) {
    const row = (by + y) * imgWidth + bx;
    for (let x = 0; x < bw; x++) {
      const v = imgData[row + x];
      mask[outIdx] = (v > threshold) === textIsBright ? 1 : 0;
      const s = (v - bg) * invSpan;
      soft[outIdx] = s < 0 ? 0 : s > 1 ? 1 : s;
      outIdx++;
    }
  }
  return { mask, soft };
};

const resample = (mask: ArrayLike<number>, maskWidth: number, x0: number, y0: number, w: number, h: number): number[] => {
  const out = new Array<number>(GLYPH_W * GLYPH_H);
  const xStarts = new Int32Array(GLYPH_W);
  const xEnds = new Int32Array(GLYPH_W);
  for (let gx = 0; gx < GLYPH_W; gx++) {
    const xa = Math.floor(x0 + (gx * w) / GLYPH_W);
    const xb = Math.ceil(x0 + ((gx + 1) * w) / GLYPH_W);
    xStarts[gx] = xa;
    xEnds[gx] = xb > xa ? xb : xa + 1;
  }
  for (let gy = 0; gy < GLYPH_H; gy++) {
    const ya = Math.floor(y0 + (gy * h) / GLYPH_H);
    const ybRaw = Math.ceil(y0 + ((gy + 1) * h) / GLYPH_H);
    const yb = ybRaw > ya ? ybRaw : ya + 1;
    const outRow = gy * GLYPH_W;
    for (let gx = 0; gx < GLYPH_W; gx++) {
      const xa = xStarts[gx];
      const xb = xEnds[gx];
      let on = 0;
      for (let y = ya; y < yb; y++) {
        const row = y * maskWidth;
        for (let x = xa; x < xb; x++) on += mask[row + x];
      }
      const n = (yb - ya) * (xb - xa);
      out[outRow + gx] = n ? on / n : 0;
    }
  }
  return out;
};

interface Run { x0: number; x1: number; y0: number; y1: number; pixels: number; gap: boolean }

const makeRun = (mask: Uint8Array, w: number, x0: number, x1: number): Run => {
  const h = mask.length / w;
  const rows = new Array<boolean>(h).fill(false);
  let pixels = 0;
  for (let y = 0; y < h; y++) {
    for (let x = x0; x <= x1; x++) {
      if (mask[y * w + x]) {
        rows[y] = true;
        pixels++;
      }
    }
  }
  const y0 = rows.indexOf(true);
  const y1 = rows.lastIndexOf(true);
  let gap = false;
  for (let y = y0; y <= y1; y++) if (!rows[y]) gap = true;
  return { x0, x1, y0, y1, pixels, gap };
};

/**
 * Splits runs where anti-aliasing joined two or more digits. A run counts as
 * joined when it is a whole number of digit widths wide; it is cut at the
 * emptiest column near each expected boundary.
 */
const splitTouching = (runs: Run[], mask: Uint8Array, w: number): Run[] => {
  const h = mask.length / w;
  const size = (r: Run) => ({ width: r.x1 - r.x0 + 1, height: r.y1 - r.y0 + 1 });
  const singles = runs
    .map(size)
    .filter(s => s.width / s.height >= 0.35 && s.width / s.height < 0.9)
    .map(s => s.width)
    .sort((a, b) => a - b);
  const out: Run[] = [];
  for (const run of runs) {
    const { width, height } = size(run);
    // A "1" is narrow, so take the widest single digit, and never under half the height.
    const single = Math.max(singles.length ? singles[singles.length - 1] : 0, 0.5 * height);
    const parts = run.gap ? 1 : Math.floor(width / single + 0.35);
    if (parts < 2 || width / height < 0.9) {
      out.push(run);
      continue;
    }
    const column = (x: number) => {
      let n = 0;
      for (let y = 0; y < h; y++) n += mask[y * w + x];
      return n;
    };
    let start = run.x0;
    for (let k = 1; k < parts; k++) {
      const target = run.x0 + Math.round((k * width) / parts);
      const reach = Math.max(1, Math.round(single * 0.25));
      let cut = target, least = Infinity;
      for (let x = Math.max(start + 1, target - reach); x <= Math.min(run.x1 - 1, target + reach); x++) {
        const n = column(x);
        if (n < least) {
          least = n;
          cut = x;
        }
      }
      out.push(makeRun(mask, w, start, cut - 1));
      start = cut;
    }
    out.push(makeRun(mask, w, start, run.x1));
  }
  return out;
};

/** The glyphs in a box, left to right. Separators (a colon or a dot) are marked, not dropped. */
export function segmentField(img: GrayImage, rawBox: Box): Glyph[] {
  const box = clampBox(img, rawBox);
  if (box.w < 2 || box.h < 2) return [];
  let darkest = 255, brightest = 0;
  for (let y = box.y; y < box.y + box.h; y++) {
    for (let x = box.x; x < box.x + box.w; x++) {
      const v = img.data[y * img.width + x];
      if (v < darkest) darkest = v;
      if (v > brightest) brightest = v;
    }
  }
  if (brightest - darkest < MIN_CONTRAST) return [];
  const { mask, soft } = textMask(img, box);
  const { w, h } = box;

  // A column lit over 90% of the box is a border or a divider, not text.
  const lit = new Array<boolean>(w).fill(false);
  for (let x = 0; x < w; x++) {
    let count = 0;
    for (let y = 0; y < h; y++) count += mask[y * w + x];
    lit[x] = count > 0 && count < 0.9 * h;
  }

  const runs: Run[] = [];
  for (let x = 0; x < w; x++) {
    if (!lit[x]) continue;
    let x1 = x;
    while (x1 + 1 < w && lit[x1 + 1]) x1++;
    runs.push(makeRun(mask, w, x, x1));
    x = x1;
  }

  const height = (r: Run) => r.y1 - r.y0 + 1;
  const width = (r: Run) => r.x1 - r.x0 + 1;
  // The coach leaves space around the digits, so whatever reaches an edge of
  // the box is the video behind the bug or a border. Nothing thinner than a
  // hair is text either.
  const background = (r: Run) =>
    r.x0 === 0 || r.x1 === w - 1 || r.y0 === 0 || r.y1 === h - 1 || width(r) < 0.08 * height(r);
  const candidates = runs.filter(r => r.pixels >= 4 && !background(r));
  const kept = splitTouching(candidates.filter(r => height(r) >= 0.15 * h), mask, w);
  if (kept.length === 0) return [];
  const tallest = Math.max(...kept.map(height));
  const widest = Math.max(...kept.map(width));
  const digits = kept.filter(r => height(r) >= 0.55 * tallest);
  const baseline = Math.max(...digits.map(r => r.y1));
  // A decimal point (45.3 in the last minute) is a small square blob sitting
  // on the digits' baseline; other small bits are noise.
  const isDot = (r: Run) =>
    height(r) < 0.35 * tallest && width(r) >= 0.08 * tallest
    && width(r) / height(r) >= 0.5 && width(r) / height(r) <= 2 && baseline - r.y1 <= 0.15 * tallest;
  const glyphs = [...kept.filter(r => height(r) >= 0.2 * tallest || isDot(r)),
    ...candidates.filter(r => height(r) < 0.15 * h && isDot(r))]
    .sort((a, b) => a.x0 - b.x0);

  return glyphs.map(r => {
    // A colon is two dots: short, or narrow with an empty band in the middle.
    const separator = height(r) < 0.55 * tallest || (r.gap && width(r) < 0.5 * widest);
    return {
      bitmap: resample(soft, w, r.x0, r.y0, width(r), height(r)),
      aspect: width(r) / height(r),
      separator,
    };
  });
}

const GLYPH_N = GLYPH_W * GLYPH_H;
const CLAMPED_X = [
  Int32Array.from({ length: GLYPH_W }, (_, x) => (x > 0 ? x - 1 : 0)),
  Int32Array.from({ length: GLYPH_W }, (_, x) => x),
  Int32Array.from({ length: GLYPH_W }, (_, x) => (x + 1 < GLYPH_W ? x + 1 : GLYPH_W - 1)),
];

const aspectPenalty = (a: Glyph | Template, b: Glyph | Template): number =>
  0.3 * Math.min(1, Math.abs(Math.log(a.aspect / b.aspect)));

const bitmapStats = (bitmap: number[]): { sa: number; varA: number } => {
  let sa = 0, saa = 0;
  for (let i = 0; i < GLYPH_N; i++) {
    const v = bitmap[i];
    sa += v;
    saa += v * v;
  }
  return { sa, varA: saa - (sa * sa) / GLYPH_N };
};

/**
 * 0 for the same shape, 1 for unrelated ones: one minus the best normalised
 * correlation over the alignments one cell apart (cropping a glyph to its
 * pixels can shift it by a cell between frames), plus a little for a
 * different width.
 */
export function glyphDistance(a: Glyph | Template, b: Glyph | Template): number {
  const shapeCost = aspectPenalty(a, b);
  const ab = a.bitmap;
  const bb = b.bitmap;
  const { sa, varA } = bitmapStats(ab);
  if (varA <= 0) return 0.5 + shapeCost;

  let best = -1;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dxi = 0; dxi < 3; dxi++) {
      const bxMap = CLAMPED_X[dxi];
      let sb = 0, sbb = 0, sab = 0;
      for (let y = 0; y < GLYPH_H; y++) {
        const by = y + dy < 0 ? 0 : y + dy >= GLYPH_H ? GLYPH_H - 1 : y + dy;
        const aRow = y * GLYPH_W;
        const bRow = by * GLYPH_W;
        if (dxi === 1) {
          for (let x = 0; x < GLYPH_W; x++) {
            const vb = bb[bRow + x];
            sb += vb;
            sbb += vb * vb;
            sab += ab[aRow + x] * vb;
          }
        } else {
          for (let x = 0; x < GLYPH_W; x++) {
            const vb = bb[bRow + bxMap[x]];
            sb += vb;
            sbb += vb * vb;
            sab += ab[aRow + x] * vb;
          }
        }
      }
      const varB = sbb - (sb * sb) / GLYPH_N;
      if (varB > 0) {
        const corr = (sab - (sa * sb) / GLYPH_N) / Math.sqrt(varA * varB);
        if (corr > best) best = corr;
      } else if (best < 0) {
        best = 0;
      }
    }
  }
  return (1 - best) / 2 + shapeCost;
}

const rounded = (bitmap: number[]) => bitmap.map(v => Math.round(v * 100) / 100);

/**
 * Templates from what the coach typed for a field, or null when the digit
 * count doesn't match. A field that shows nothing (a shot clock off in a dead
 * ball) is typed empty and teaches nothing.
 */
export function labelGlyphs(glyphs: Glyph[], text: string): Template[] | null {
  const digits = text.replace(/\s/g, "").replace(/[:.,]/g, "");
  const shapes = glyphs.filter(g => !g.separator);
  if (digits === "" && shapes.length === 0) return [];
  if (!/^\d+$/.test(digits)) return null;
  if (shapes.length !== digits.length) return null;
  return shapes.map((g, i) => ({ label: digits[i], bitmap: rounded(g.bitmap), aspect: Math.round(g.aspect * 1000) / 1000 }));
}

/** Adds templates, leaving out ones that repeat a template already there. */
export function mergeTemplates(existing: Template[], added: Template[]): Template[] {
  const out = [...existing];
  for (const t of added) {
    if (!out.some(o => o.label === t.label && aspectPenalty(o, t) < SAME_TEMPLATE && glyphDistance(o, t) < SAME_TEMPLATE)) {
      out.push(t);
    }
  }
  return out;
}

/**
 * The first typed digit the app already knows as another digit, or null. A
 * typo, or a frame caught as the score changed, would otherwise teach a 6 as
 * a 7 and the field would read either at random.
 */
export function conflictingDigit(existing: Template[], added: Template[]): { typed: string; known: string } | null {
  for (const t of added) {
    const other = existing.find(
      o => o.label !== t.label && aspectPenalty(o, t) <= KNOWN_DISTANCE && glyphDistance(o, t) <= KNOWN_DISTANCE,
    );
    if (other) return { typed: t.label, known: other.label };
  }
  return null;
}

/** Glyphs no learned digit is close to: what the coach still has to teach. */
export function unknownGlyphs(glyphs: Glyph[], templates: Template[]): number {
  return glyphs.filter(
    g => !g.separator && !templates.some(t => aspectPenalty(g, t) <= KNOWN_DISTANCE && glyphDistance(g, t) <= KNOWN_DISTANCE),
  ).length;
}

/** The frame to ask about next: the one with the most unknown glyphs, or null when none has any. */
export function nextFrameToTeach(unknownPerFrame: number[], skipped: Set<number>): number | null {
  let best: number | null = null, most = 0;
  unknownPerFrame.forEach((n, i) => {
    if (!skipped.has(i) && n > most) {
      best = i;
      most = n;
    }
  });
  return best;
}

/** The field as digits, with ":" for a separator, or null when any glyph matches no template. */
export function readField(img: GrayImage, box: Box, templates: Template[]): string | null {
  if (templates.length === 0) return null;
  const glyphs = segmentField(img, box);
  let text = "";
  for (const glyph of glyphs) {
    if (glyph.separator) {
      text += ":";
      continue;
    }
    let best: Template | null = null, bestDistance = MATCH_DISTANCE;
    for (const t of templates) {
      // aspectPenalty is a strict lower bound on glyphDistance since correlation <= 1.
      if (aspectPenalty(glyph, t) > bestDistance) continue;
      const d = glyphDistance(glyph, t);
      if (d <= bestDistance) {
        best = t;
        bestDistance = d;
      }
    }
    if (!best) return null;
    text += best.label;
  }
  const trimmed = text.replace(/^:+|:+$/g, "");
  return /\d/.test(trimmed) ? trimmed : null;
}

export function parseScore(text: string | null): number | null {
  return text && /^\d{1,3}$/.test(text) ? Number(text) : null;
}

/** Seconds left. `m:ss`, `s:t` (tenths in the last minute), or digits alone. */
export function parseClock(text: string | null): number | null {
  if (!text) return null;
  const parts = text.split(":");
  if (parts.length === 2) {
    const [a, b] = parts;
    if (!/^\d{1,2}$/.test(a)) return null;
    if (/^\d$/.test(b)) return Number(a);
    if (/^\d{2}$/.test(b) && Number(b) < 60) return Number(a) * 60 + Number(b);
    return null;
  }
  if (parts.length !== 1 || !/^\d{1,4}$/.test(text)) return null;
  if (text.length <= 2) return Number(text);
  const seconds = Number(text.slice(-2));
  return seconds < 60 ? Number(text.slice(0, -2)) * 60 + seconds : null;
}

/** Whole seconds on the shot clock; `4:2` (4.2 s) is 4. */
export function parseShot(text: string | null): number | null {
  if (!text) return null;
  const parts = text.split(":");
  if (parts.length === 2 && /^\d{1,2}$/.test(parts[0]) && /^\d$/.test(parts[1])) return Number(parts[0]);
  return parts.length === 1 && /^\d{1,2}$/.test(text) ? Number(text) : null;
}

export interface FrameReading { home: number | null; away: number | null; clock: number | null; shot: number | null }

const mergedTemplatesCache = new WeakMap<
  Partial<Record<FieldKey, Template[]>>,
  Record<FieldKey, Template[]>
>();

const resolveFrameTemplates = (
  templates: Partial<Record<FieldKey, Template[]>>,
): Record<FieldKey, Template[]> => {
  let cached = mergedTemplatesCache.get(templates);
  if (!cached) {
    const clockOwn = templates.clock ?? [];
    const shotOwn = templates.shot ?? [];
    const clockLabels = new Set(clockOwn.map(t => t.label));
    const shotLabels = new Set(shotOwn.map(t => t.label));
    cached = {
      home: templates.home ?? [],
      away: templates.away ?? [],
      clock: [...clockOwn, ...shotOwn.filter(t => !clockLabels.has(t.label))],
      shot: [...shotOwn, ...clockOwn.filter(t => !shotLabels.has(t.label))],
    };
    mergedTemplatesCache.set(templates, cached);
  }
  return cached;
};

/** Every drawn field of one frame, parsed. A field with no box or no templates is null. */
export function readFrame(
  img: GrayImage, boxes: Partial<Record<FieldKey, Box>>, templates: Partial<Record<FieldKey, Template[]>>,
): FrameReading {
  // Bugs draw both clocks in one font, and teaching can miss a digit on one of
  // them, so a digit a clock was never taught comes from the other clock.
  const resolved = resolveFrameTemplates(templates);
  const read = (field: FieldKey) => {
    const box = boxes[field];
    return box ? readField(img, box, resolved[field]) : null;
  };
  return { home: parseScore(read("home")), away: parseScore(read("away")), clock: parseClock(read("clock")), shot: parseShot(read("shot")) };
}
