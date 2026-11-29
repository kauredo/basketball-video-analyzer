// The text colour for a label filled with a category colour. Projects keep
// their own colours (old defaults, a coach's picks), so this works from the
// colour itself rather than assuming the current palette.

export const CHIP_INK = "#1B1813";
export const CHIP_PAPER = "#F6F2EA";

/** WCAG relative luminance of a #rgb or #rrggbb colour, or null if it is not one. */
export function luminance(hex: string): number | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const digits = m[1].length === 3 ? [...m[1]].map(d => d + d).join("") : m[1];
  const [r, g, b] = [0, 2, 4].map(i => {
    const c = parseInt(digits.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (a: number, b: number): number => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** Ink or paper, whichever has more contrast on `background`; ink for anything unreadable. */
export function chipInk(background: string): string {
  const bg = luminance(background);
  if (bg === null) return CHIP_INK;
  const ink = luminance(CHIP_INK) as number;
  const paper = luminance(CHIP_PAPER) as number;
  return contrast(bg, paper) > contrast(bg, ink) ? CHIP_PAPER : CHIP_INK;
}
