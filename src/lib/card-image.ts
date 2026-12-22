"use client";

import type { BirthChartResult } from "@/lib/astrology/types";
import { moonLineFor } from "@/lib/moon-lines";
import { dayReading } from "@/lib/day-reading";
import { LOGO_INK, logoMarkSvg } from "@/lib/logo";
import type { Panchang } from "@/lib/astrology/panchang";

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

/**
 * The room each house has on a North Indian chart: the largest box that fits inside the cell,
 * in per cent of the chart's width and height, measured off the drawn geometry with a margin
 * for the line. The diamonds are near square, the side cells narrow and tall, the top and
 * bottom cells wide and short, so a stack has to be laid out per cell rather than one way for
 * all twelve.
 */
const CELL: [number, number, number, number][] = [
  [38, 13.2, 62, 36.8], [13.4, 2.6, 36.6, 12.2], [2.6, 13.6, 12.4, 36.4],
  [13, 38.2, 37, 61.8], [2.6, 63.6, 12.4, 86.4], [13.6, 87.6, 36.4, 97.4],
  [38, 63.2, 62, 86.8], [63.6, 87.6, 86.4, 97.4], [87.6, 63.6, 97.4, 86.4],
  [63, 38.2, 87, 61.8], [87.6, 13.6, 97.4, 36.4], [63.4, 2.6, 86.6, 12.2],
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
/**
 * The app's own mark, drawn on the paper.
 *
 * The card and the app header show the same drawing: `logoMarkSvg` is the geometry
 * `AstroLogo` renders, so the card cannot drift from the app. One ink colour, warm enough to
 * hold on cream, so nothing is inverted to make it read.
 */
const markCache = new Map<number, Promise<HTMLImageElement | null>>();
function markImage(size: number): Promise<HTMLImageElement | null> {
  const cached = markCache.get(size);
  if (cached) return cached;
  const loading = new Promise<HTMLImageElement | null>((resolve) => {
    if (typeof Image === "undefined") return resolve(null);
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(logoMarkSvg(size, LOGO_INK))}`;
  });
  markCache.set(size, loading);
  return loading;
}

async function drawMark(ctx: CanvasRenderingContext2D, size: number, top: number): Promise<void> {
  const image = await markImage(size);
  if (!image) return;
  ctx.drawImage(image, Math.round((W - size) / 2), top, size, size);
}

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
  // Type sizes are given at the 560px chart and scaled to whatever the chart is drawn at.
  const px = (v: number) => Math.round((v / 560) * size);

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

  const byHouse: Record<number, string[]> = {};
  planets.forEach(({ mark, sign }) => {
    const house = ((sign - asc + 12) % 12) + 1;
    byHouse[house] = [...(byHouse[house] ?? []), mark];
  });

  /**
   * The house number and the planets in that house are drawn as one block, centred in the room
   * the cell actually has: two letters to a row where the cell is wider than it is tall, one to
   * a row where it is not, and the letters shrinking until the whole block fits. A single column
   * of four runs into the diagonal; a chart with four planets in one house is ordinary.
   */
  let ascBaseline = 0;
  for (let house = 1; house <= 12; house += 1) {
    const [x0, y0, x1, y1] = CELL[house - 1];
    const marks = byHouse[house] ?? [];
    const count = marks.length;
    const centerX = at((x0 + x1) / 2);
    const middleY = at((y0 + y1) / 2);
    const number = String(((asc + house - 1) % 12) + 1);

    if (count === 0) {
      ctx.fillStyle = SIGN_INK;
      ctx.font = `${px(22)}px ${family}`;
      ctx.fillText(number, centerX, middleY + px(8));
      if (house === 1) ascBaseline = middleY + px(8);
      continue;
    }

    const boxW = at(x1 - x0);
    const boxH = at(y1 - y0);
    const columns = boxW >= boxH ? 2 : 1;
    const rows = Math.ceil(count / columns);

    let markSize = count <= 2 ? 28 : count === 3 ? 23 : 21;
    let numberSize = 22;
    let pitch = 0;
    let blockH = 0;
    for (;; markSize -= 1) {
      pitch = markSize * 1.15;
      numberSize = Math.min(22, Math.round(markSize * 1.05));
      ctx.font = `${px(markSize)}px ${family}`;
      const widest = Math.max(...marks.map((mark) => ctx.measureText(mark).width));
      const blockW = columns === 1 ? widest : markSize * 1.45 * 2 + widest;
      const planetsH = (rows - 1) * pitch + markSize * 0.75;
      blockH = numberSize * 0.72 + markSize * 0.5 + planetsH;
      if ((blockW <= boxW && blockH <= boxH) || markSize <= 10) break;
    }

    const top = middleY - (blockH / 560) * size / 2;
    const numberBaseline = top + (numberSize * 0.72 * size) / 560;
    if (house === 1) ascBaseline = numberBaseline;

    ctx.fillStyle = SIGN_INK;
    ctx.font = `${px(numberSize)}px ${family}`;
    ctx.fillText(number, centerX, numberBaseline);

    ctx.fillStyle = HEADLINE;
    ctx.font = `${px(markSize)}px ${family}`;
    const firstBaseline = numberBaseline + ((markSize * 1.25) / 560) * size;
    const column = (markSize * 1.45 * size) / 560;
    marks.forEach((mark, index) => {
      const row = Math.floor(index / columns);
      const alone = columns === 2 && index === count - 1 && count % 2 === 1;
      const offsetX = columns === 1 || alone ? 0 : index % 2 === 0 ? -column : column;
      ctx.fillText(mark, centerX + offsetX, firstBaseline + (row * pitch * size) / 560);
    });
  }

  ctx.fillStyle = SIGN_INK;
  ctx.font = `${px(15)}px ${family}`;
  tracked(ctx, "ASC", at((CELL[0][0] + CELL[0][2]) / 2), ascBaseline - px(26), px(1));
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

  await drawMark(ctx, 46, 34);

  ctx.fillStyle = GOLD;
  ctx.font = `24px ${family}`;
  tracked(ctx, "ASTROVERSE", W / 2, 132, 8);

  if (name) {
    ctx.fillStyle = GOLD;
    ctx.font = `70px ${family}`;
    ctx.textAlign = "center";
    ctx.fillText(name.slice(0, 24), W / 2, 216);
  }

  const headline = `Your Moon is in ${moonSign}`;
  let headlineSize = 104;
  ctx.font = `${headlineSize}px ${family}`;
  const headlineWidth = ctx.measureText(headline).width;
  if (headlineWidth > COL) headlineSize = Math.floor((headlineSize * COL) / headlineWidth);
  ctx.fillStyle = HEADLINE;
  ctx.font = `${headlineSize}px ${family}`;
  ctx.textAlign = "center";
  ctx.fillText(headline, W / 2, 306);

  ctx.fillStyle = GOLD;
  ctx.globalAlpha = 0.8;
  ctx.fillRect(W / 2 - 60, 344, 120, 2);
  ctx.globalAlpha = 1;

  const planets = birth.planets
    .map((position) => {
      const mark = MARKS[position.planet];
      const sign = SIGNS.indexOf(position.sign);
      return mark && sign >= 0 ? { mark, sign } : null;
    })
    .filter((entry): entry is { mark: string; sign: number } => entry !== null);

  chart(ctx, asc, planets, 434, family);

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

/**
 * The card for a day, drawn on the device like the Moon card.
 *
 * Same paper and the same type hierarchy as the card above, but the question is different:
 * this one says how the day will go for this reader. The words come from `dayReading`, which
 * is computed from today's panchang against this reader's own Moon, so two people get
 * different cards and the same person gets a different card tomorrow.
 */
export async function dayCardBlob({
  chart: birth,
  name,
  panchang,
  at,
}: {
  chart: BirthChartResult | null;
  name: string | null;
  panchang: Panchang;
  at: Date;
}): Promise<Blob | null> {
  const moon = birth?.planets.find((position) => position.planet === "Moon");
  if (!moon) return null;
  const reading = dayReading(moon.longitude, panchang, at);

  const { family } = await readyFace();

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

  await drawMark(ctx, 50, 40);

  // The date where the card's own name sits on the Moon card: the day is what this is about.
  ctx.fillStyle = GOLD;
  ctx.font = `24px ${family}`;
  tracked(ctx, reading.eyebrow, W / 2, 140, 6);

  // The headline is the hero: the day's shape in plain words, in at most two lines, at the
  // largest size that still fits the column.
  ctx.textAlign = "center";
  let headlineSize = 110;
  let headlineLines: string[] = [reading.headline];
  for (; headlineSize >= 54; headlineSize -= 2) {
    ctx.font = `${headlineSize}px ${family}`;
    const lines = breakLines(ctx, reading.headline, 2);
    const widest = Math.max(...lines.map((line) => ctx.measureText(line).width));
    if (widest <= COL) {
      headlineLines = lines;
      break;
    }
  }
  const headlineLead = Math.round(headlineSize * 1.12);

  ctx.font = `42px ${family}`;
  const whyLines = breakLines(ctx, reading.why, 2);
  const goodLines = breakLines(ctx, reading.good, 2);
  const avoidLines = breakLines(ctx, reading.avoid, 2);
  const lead = 54;

  // The whole block is centred in the paper below the date, so a short day and a long one
  // both sit in the card rather than one hugging the top and the other the foot.
  const GAP = 74;
  const PAUSE = 62;
  const blockH =
    (name ? 70 + GAP : 0) +
    headlineLines.length * headlineLead +
    GAP + 2 + GAP +
    whyLines.length * lead +
    PAUSE +
    goodLines.length * lead +
    22 +
    avoidLines.length * lead;
  let y = 272 + Math.max(0, (906 - blockH) / 2);

  if (name) {
    ctx.fillStyle = GOLD;
    ctx.font = `70px ${family}`;
    ctx.fillText(name.slice(0, 24), W / 2, y + 58);
    y += 70 + GAP;
  }

  ctx.fillStyle = HEADLINE;
  ctx.font = `${headlineSize}px ${family}`;
  headlineLines.forEach((line, index) => {
    ctx.fillText(line, W / 2, y + Math.round(headlineSize * 0.86) + index * headlineLead);
  });
  y += headlineLines.length * headlineLead;

  ctx.fillStyle = GOLD;
  ctx.globalAlpha = 0.8;
  ctx.fillRect(W / 2 - 60, y + GAP, 120, 2);
  ctx.globalAlpha = 1;
  y += GAP + 2 + GAP;

  ctx.fillStyle = BODY;
  ctx.font = `42px ${family}`;
  whyLines.forEach((line, index) => {
    ctx.fillText(line, W / 2, y + 32 + index * lead);
  });
  y += whyLines.length * lead + PAUSE;

  // What the day is good for, then what to avoid: the two lines a reader can act on.
  goodLines.forEach((line, index) => {
    ctx.fillText(line, W / 2, y + 32 + index * lead);
  });
  y += goodLines.length * lead + 22;

  ctx.fillStyle = BODY;
  avoidLines.forEach((line, index) => {
    ctx.fillText(line, W / 2, y + 32 + index * lead);
  });

  ctx.fillStyle = MUTED;
  ctx.font = `22px ${family}`;
  tracked(ctx, "@ASTROVERSEMINI_BOT", W / 2, 1266, 4);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
