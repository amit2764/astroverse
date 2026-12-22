/**
 * The AstroVerse mark, as geometry.
 *
 * The same drawing the app's header uses (components/AstroLogo.tsx imports these), kept here
 * so a canvas can draw it too: a card drawn on the device has no React tree to render an SVG
 * from, and the mark on a card has to be the mark in the app, not a second drawing of it.
 *
 * One ink colour on purpose. It is a warm brown that holds on the cream paper the cards use,
 * so nothing has to be inverted or knocked out.
 */

export const LOGO_INK = "#7A4E24";

export const LOGO_CRESCENT = "M 61.6 18.04 A 34 34 0 1 0 61.6 81.96 A 32 32 0 0 1 61.6 18.04 Z";

export const LOGO_STAR =
  "50,32.4 52.14,44.83 62.45,37.55 55.17,47.86 67.6,50 55.17,52.14 62.45,62.45 52.14,55.17 50,67.6 47.86,55.17 37.55,62.45 44.83,52.14 32.4,50 44.83,47.86 37.55,37.55 47.86,44.83";

/** The four cardinal ticks of the small-size mark. */
export const LOGO_TICKS: [number, number, number, number][] = [
  [85.6, 50, 94, 50],
  [50, 85.6, 50, 94],
  [14.4, 50, 6, 50],
  [50, 14.4, 50, 6],
];

/** The mark at small sizes as a standalone SVG string, for drawing into a canvas. */
export function logoMarkSvg(size: number, colour: string = LOGO_INK): string {
  const ticks = LOGO_TICKS.map(
    ([x1, y1, x2, y2]) =>
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${colour}" stroke-width="3" stroke-linecap="round"/>`
  ).join("");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}">`,
    ticks,
    `<circle cx="50" cy="50" r="44" stroke="${colour}" stroke-width="3.4" fill="none"/>`,
    `<path d="${LOGO_CRESCENT}" fill="${colour}"/>`,
    `<polygon points="${LOGO_STAR}" fill="${colour}"/>`,
    `</svg>`,
  ].join("");
}
