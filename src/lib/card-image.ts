"use client";

import type { BirthChartResult } from "@/lib/astrology/types";
import { moonLineFor } from "@/lib/moon-lines";

/**
 * The Moon card, drawn on the device.
 *
 * The chart is already computed in this browser, so the card is drawn here too: no name, no
 * birth detail and no placement ever leaves the device to make an image. That is why this
 * file exists instead of a route that takes a chart in a URL, where the address bar, the
 * history, a forwarded link and the server's access log would each keep a copy.
 */

const W = 1080;
const H = 1350;
const PAD = 70;
const COL = W - PAD * 2;
const CHART = 560;

/* Paper: a cream ground, the chart in deep ink, gold kept for the name and the rule, and
   near-black for the words, so the sentence is the strongest thing on the card. */
const GOLD = "#8a6a2f";
const HEADLINE = "#241f1a";
const BODY = "#241f1a";
const CHART_INK = "#3a322a";
const SIGN_INK = "#4a3b22";
const MUTED = "#6b5f4f";

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

const MARKS: Record<string, string> = {
  Sun: "Su", Moon: "Mo", Mercury: "Me", Venus: "Ve", Mars: "Ma",
  Jupiter: "Ju", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke",
};

/** Where each house sits on a North Indian chart, as a share of its width and height. */
const ANCHOR: [number, number][] = [
  [50, 27], [25, 14], [14, 27], [27, 50], [14, 73], [25, 86],
  [50, 73], [75, 86], [86, 73], [73, 50], [86, 27], [75, 14],
];

/**
 * The card's face, served by this app so every device draws the same letterforms and the
 * line breaks measured here are the line breaks a reader sees. If it cannot be loaded the
 * card still draws in the app's own serif, with one more line allowed for the wider face.
 */
const CARD_FACE = "CardSerif";

async function readyFace(): Promise<{ family: string; fitsThree: boolean }> {
  try {
    await document.fonts.load(`54px "${CARD_FACE}"`);
    await document.fonts.load(`104px "${CARD_FACE}"`);
    if (document.fonts.check(`54px "${CARD_FACE}"`)) {
      return { family: `"${CARD_FACE}", Georgia, serif`, fitsThree: true };
    }
  } catch {
    // A browser that refuses the load falls back below.
  }
  const sample = document.querySelector(".serif");
  const family = sample ? getComputedStyle(sample).fontFamily : "";
  return { family: family && family.trim() ? family : "Georgia, serif", fitsThree: false };
}

/** Paper, not sky: a fine speckle you read as texture rather than as anything on the card. */
function grain(ctx: CanvasRenderingContext2D) {
  for (let i = 0; i < 520; i += 1) {
    const a = Math.sin(i * 12.9898) * 43758.5453;
    const b = Math.sin(i * 78.233) * 12345.6789;
    const x = Math.abs(a % 1) * W;
    const y = Math.abs(b % 1) * H;
    const r = 0.4 + Math.abs(a % 1) * 0.9;
    ctx.globalAlpha = 0.03 + Math.abs(b % 1) * 0.05;
    ctx.fillStyle = "#6b5738";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Letters with air between them, which canvas has no setting for. */
function tracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  baseline: number,
  spacing: number
) {
  const widths = [...text].map((letter) => ctx.measureText(letter).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + spacing * (text.length - 1);
  let x = centerX - total / 2;
  ctx.textAlign = "left";
  [...text].forEach((letter, index) => {
    ctx.fillText(letter, x, baseline);
    x += widths[index] + spacing;
  });
}

function chart(
  ctx: CanvasRenderingContext2D,
  asc: number,
  planets: { mark: string; sign: number }[],
  top: number,
  family: string
) {
  const size = CHART;
  const left = (W - size) / 2;
  const at = (v: number) => (v / 100) * size;

  ctx.save();
  ctx.translate(left, top);
  ctx.strokeStyle = CHART_INK;
  ctx.lineCap = "butt";

  ctx.lineWidth = (0.55 / 100) * size;
  ctx.strokeRect(0.6, 0.6, size - 1.2, size - 1.2);

  ctx.lineWidth = (0.45 / 100) * size;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, size);
  ctx.moveTo(size, 0);
  ctx.lineTo(0, size);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size, size / 2);
  ctx.lineTo(size / 2, size);
  ctx.lineTo(0, size / 2);
  ctx.closePath();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.font = `${Math.round((22 / 560) * size)}px ${family}`;
  ctx.fillStyle = SIGN_INK;
  ANCHOR.forEach(([x, y], index) => {
    ctx.fillText(String(((asc + index) % 12) + 1), at(x), at(y) - 8);
  });

  ctx.font = `${Math.round((15 / 560) * size)}px ${family}`;
  ctx.fillStyle = SIGN_INK;
  tracked(ctx, "ASC", at(ANCHOR[0][0]), at(ANCHOR[0][1]) - 34, 1);

  ctx.font = `${Math.round((28 / 560) * size)}px ${family}`;
  ctx.fillStyle = HEADLINE;
  ctx.textAlign = "center";
  const byHouse: Record<number, string[]> = {};
  planets.forEach(({ mark, sign }) => {
    const house = ((sign - asc + 12) % 12) + 1;
    byHouse[house] = [...(byHouse[house] ?? []), mark];
  });
  Object.entries(byHouse).forEach(([house, marks]) => {
    const [x, y] = ANCHOR[Number(house) - 1];
    marks.forEach((mark, index) => {
      ctx.fillText(mark, at(x), at(y) + 20 + index * 30);
    });
  });
  ctx.restore();
}

/**
 * Break the sentence into three lines that fill the column evenly.
 *
 * Three lines of about nine hundred pixels is what the card wants; the cost is the squared
 * distance from a full line, so the breaks land as even as the words allow, and a short last
 * line is charged for separately. Every line has to fit the column, so nothing overflows
 * whatever face the device has.
 */
function breakLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  count = 3
): string[] {
  const words = text.split(" ");
  const width = (from: number, to: number) => ctx.measureText(words.slice(from, to).join(" ")).width;
  const cost: (number | null)[][] = Array.from({ length: count + 1 }, () =>
    Array.from({ length: words.length + 1 }, () => null)
  );
  const from: number[][] = Array.from({ length: count + 1 }, () =>
    Array.from({ length: words.length + 1 }, () => 0)
  );
  cost[0][0] = 0;

  for (let line = 1; line <= count; line += 1) {
    for (let end = 1; end <= words.length; end += 1) {
      for (let start = 0; start < end; start += 1) {
        const before = cost[line - 1][start];
        if (before === null) continue;
        const measured = width(start, end);
        if (measured > COL) continue;
        const charge =
          line < count
            ? (COL - measured) ** 2
            : Math.max(0, 0.8 * COL - measured) ** 2;
        const total = before + charge;
        if (cost[line][end] === null || total < (cost[line][end] as number)) {
          cost[line][end] = total;
          from[line][end] = start;
        }
      }
    }
  }

  if (cost[count][words.length] === null) {
    // A sentence too long for three even lines still has to fit: let the renderer wrap it.
    return [text];
  }

  const lines: string[] = [];
  let end = words.length;
  for (let line = count; line > 0; line -= 1) {
    const start = from[line][end];
    lines.unshift(words.slice(start, end).join(" "));
    end = start;
  }
  return lines;
}

/** The largest size the headline fits the column in, starting from the size the card wants. */
function justified(
  ctx: CanvasRenderingContext2D,
  words: string[],
  baseline: number,
  justify: boolean
) {
  const widths = words.map((word) => ctx.measureText(word).width);
  const sum = widths.reduce((total, width) => total + width, 0);
  // A line that already fills or overflows the column keeps its own spaces rather than
  // being squeezed: the card never pulls words together to make a fit.
  const gap =
    justify && words.length > 1 && sum < COL
      ? (COL - sum) / (words.length - 1)
      : ctx.measureText(" ").width;
  let x = PAD;
  ctx.textAlign = "left";
  words.forEach((word, index) => {
    ctx.fillText(word, x, baseline);
    x += widths[index] + gap;
  });
}

export interface MoonCardInput {
  chart: BirthChartResult | null;
  name: string | null;
}

/**
 * The card for this reader's own chart, as a PNG blob. Null when there is no chart to draw:
 * a card with no first house would be a drawing of nothing.
 */
export async function moonCardBlob({ chart: birth, name }: MoonCardInput): Promise<Blob | null> {
  if (!birth || !birth.ascendantSign) return null;
  const asc = SIGNS.indexOf(birth.ascendantSign);
  if (asc < 0) return null;
  const moon = birth.planets.find((position) => position.planet === "Moon");
  const moonSign = moon?.sign ?? birth.moonSign;
  const sentence = moonLineFor(moonSign);
  if (!sentence) return null;

  const { family, fitsThree } = await readyFace();

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const paper = ctx.createLinearGradient(0, 0, 0, H);
  paper.addColorStop(0, "#f6eeda");
  paper.addColorStop(0.6, "#f2e8d5");
  paper.addColorStop(1, "#ebdfc6");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  grain(ctx);

  ctx.fillStyle = GOLD;
  ctx.font = `24px ${family}`;
  tracked(ctx, "ASTROVERSE", W / 2, 92, 8);

  if (name) {
    ctx.fillStyle = GOLD;
    ctx.font = `70px ${family}`;
    ctx.textAlign = "center";
    ctx.fillText(name.slice(0, 24), W / 2, 182);
  }

  const headline = `Your Moon is in ${moonSign}`;
  let headlineSize = 104;
  ctx.font = `${headlineSize}px ${family}`;
  const headlineWidth = ctx.measureText(headline).width;
  if (headlineWidth > COL) headlineSize = Math.floor((headlineSize * COL) / headlineWidth);
  ctx.fillStyle = HEADLINE;
  ctx.font = `${headlineSize}px ${family}`;
  ctx.textAlign = "center";
  ctx.fillText(headline, W / 2, 280);

  ctx.fillStyle = GOLD;
  ctx.globalAlpha = 0.8;
  ctx.fillRect(W / 2 - 60, 318, 120, 2);
  ctx.globalAlpha = 1;

  const planets = birth.planets
    .map((position) => {
      const mark = MARKS[position.planet];
      const sign = SIGNS.indexOf(position.sign);
      return mark && sign >= 0 ? { mark, sign } : null;
    })
    .filter((entry): entry is { mark: string; sign: number } => entry !== null);

  chart(ctx, asc, planets, 422, family);

  ctx.fillStyle = BODY;
  ctx.font = `54px ${family}`;
  // Three even lines where the face allows it; a wider fallback face gets a fourth rather
  // than a line that runs off the card.
  const lines = fitsThree ? breakLines(ctx, sentence, 3) : breakLines(ctx, sentence, 4);
  lines.forEach((line, index) => {
    const last = index === lines.length - 1;
    justified(ctx, line.split(" "), 1038 + index * 67, !last);
  });

  ctx.fillStyle = MUTED;
  ctx.font = `22px ${family}`;
  tracked(ctx, "@ASTROVERSEMINI_BOT", W / 2, 1266, 4);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
