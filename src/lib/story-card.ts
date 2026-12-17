/**
 * The story card: a real 1080x1920 PNG drawn from the app's own tokens, not a screenshot.
 *
 * Everything on it is drawn from the reading the person is looking at: the question, the
 * draw itself, the badge, the headline, the takeaway, the next step and the date. The
 * colours are read from the stylesheet at the moment of drawing, so the card is Paper when
 * the app is Paper and Night when it is Night, and the two can never drift apart.
 *
 * The draw is the card's anchor. A share card that is a text block on a blank rectangle
 * does not look like it came from this app; the glyphs the reading screen already shows do.
 */

export interface StoryCardFigure {
  glyph: string;
  name: string;
  note: string;
}

export interface StoryCardInput {
  question: string;
  pill: string;
  /** The words that sit beside the badge on the screen. A bare "CAUTION" chip on a card
      reads as a warning about the reader, so the card carries the qualifier too. */
  qualifier?: string | null;
  band: "yes" | "hold" | "no";
  headline: string;
  /** The draw, in the order the spread shows it. This is what the card is built around. */
  spread?: StoryCardFigure[];
  council: number | null;
  /** The verdict's own caution, when it has one. Health and money cards must not drop it. */
  caution?: string | null;
  /** The reading's own words, so the card carries the answer and not only its title. */
  takeaway?: string | null;
  /** The verdict's next step, which is the one action worth putting on something he posts. */
  nextStep?: string | null;
  method: string;
  date: Date;
}

const W = 1080;
const H = 1920;
const PAD = 96;
const FOOT = H - PAD + 8;

function token(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

const SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

/** Break text into lines that fit `max` pixels in the current font. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** The app's own mark: a crescent inside a ring, the same shape the nav disc carries. */
function crescent(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, ink: string) {
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0)";
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.arc(cx + r * 0.46, cy - r * 0.3, r * 0.66, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export async function renderStoryCard(input: StoryCardInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available in this browser.");

  const bg = token("--bg", "#f6efe4");
  const ink = token("--text", "#2c221e");
  const soft = token("--text-soft", "#5b4f45");
  const muted = token("--muted", "#8a7c6d");
  const accent = token("--accent", "#8a5a2b");
  const border = token("--border", "#ddd4c7");
  const badgeBg = token(`--badge-${input.band}-bg`, "#e2efe0");
  const badgeInk = token(`--badge-${input.band}-text`, "#255922");
  const inner = W - PAD * 2;
  const spread = (input.spread ?? []).slice(0, 3);

  /**
   * Draw the whole card at a type scale, and report where the copy ended. The card is
   * 1080x1920 with a foot that is fixed, so the copy has to fit above it: a reading with a
   * long question, three cards and a caution would otherwise run through the foot, which is
   * what the health card did before this loop existed. Nothing is dropped to make it fit;
   * the type comes down instead.
   */
  const paint = (k: number): number => {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = border;
    ctx.lineWidth = 3;
    roundRect(ctx, 36, 36, W - 72, H - 72, 48);
    ctx.stroke();

    // Head: the crescent and the wordmark, and the date.
    crescent(ctx, PAD + 22, 152, 22, accent);
    ctx.textAlign = "left";
    ctx.font = `600 42px ${SERIF}`;
    ctx.fillStyle = ink;
    ctx.fillText("Astro", PAD + 62, 166);
    const astroWidth = ctx.measureText("Astro").width;
    ctx.fillStyle = accent;
    ctx.fillText("Verse", PAD + 62 + astroWidth, 166);
    ctx.font = `600 28px ${SANS}`;
    ctx.fillStyle = muted;
    ctx.textAlign = "right";
    ctx.fillText(input.date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }), W - PAD, 166);
    ctx.textAlign = "left";

    let y = 288;
    ctx.font = `700 26px ${SANS}`;
    ctx.fillStyle = muted;
    ctx.fillText("THE QUESTION", PAD, y);
    y += 66 * k;
    ctx.font = `600 ${Math.round(58 * k)}px ${SERIF}`;
    ctx.fillStyle = ink;
    for (const line of wrap(ctx, input.question, inner)) {
      ctx.fillText(line, PAD, y);
      y += Math.round(68 * k);
    }

    // The draw: the reading's own glyphs, large and quiet, as the anchor of the card.
    if (spread.length) {
      y += 52 * k;
      const colWidth = inner / spread.length;
      const glyphSize = Math.round(150 * k);
      const glyphBaseline = y + glyphSize;
      spread.forEach((card, index) => {
        const cx = PAD + colWidth * (index + 0.5);
        ctx.textAlign = "center";
        ctx.font = `400 ${glyphSize}px ${SERIF}`;
        ctx.fillStyle = spread.length === 1 || index === 1 ? ink : soft;
        ctx.fillText(card.glyph, cx, glyphBaseline);
        ctx.font = `600 ${Math.round(34 * k)}px ${SERIF}`;
        ctx.fillStyle = ink;
        ctx.fillText(card.name, cx, glyphBaseline + Math.round(62 * k));
        ctx.font = `700 ${Math.round(24 * k)}px ${SANS}`;
        ctx.fillStyle = muted;
        ctx.fillText(card.note.toUpperCase(), cx, glyphBaseline + Math.round(104 * k));
      });
      ctx.textAlign = "left";
      y = glyphBaseline + Math.round(104 * k);
    }

    // The badge and its qualifier.
    y += 128 * k;
    ctx.font = `700 30px ${SANS}`;
    const pillText = input.pill.toUpperCase();
    const pillWidth = ctx.measureText(pillText).width + 56;
    ctx.fillStyle = badgeBg;
    roundRect(ctx, PAD, y - 38, pillWidth, 58, 29);
    ctx.fill();
    ctx.fillStyle = badgeInk;
    ctx.fillText(pillText, PAD + 28, y);
    if (input.qualifier) {
      ctx.font = `400 30px ${SANS}`;
      ctx.fillStyle = muted;
      const lines = wrap(ctx, input.qualifier, inner - pillWidth - 26);
      ctx.fillText(lines[0] ?? "", PAD + pillWidth + 26, y);
    }

    // The headline, sized to fill the frame rather than to fit it.
    y += 92 * k;
    const headlineSize = Math.round(84 * k);
    const headlineStep = Math.round(headlineSize * 1.16);
    ctx.font = `600 ${headlineSize}px ${SERIF}`;
    ctx.fillStyle = ink;
    for (const line of wrap(ctx, input.headline, inner)) {
      ctx.fillText(line, PAD, y);
      y += headlineStep;
    }

    // The caution, before anything decorative.
    if (input.caution) {
      y += 22 * k;
      ctx.font = `400 ${Math.round(34 * k)}px ${SANS}`;
      ctx.fillStyle = soft;
      for (const line of wrap(ctx, input.caution, inner)) {
        ctx.fillText(line, PAD, y);
        y += Math.round(46 * k);
      }
    }

    // The reading in its own words, under a hairline.
    if (input.takeaway) {
      y += 40 * k;
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PAD, y - 56);
      ctx.lineTo(W - PAD, y - 56);
      ctx.stroke();
      ctx.font = `400 ${Math.round(42 * k)}px ${SERIF}`;
      ctx.fillStyle = soft;
      for (const line of wrap(ctx, input.takeaway, inner)) {
        ctx.fillText(line, PAD, y);
        y += Math.round(58 * k);
      }
    }

    // The next step, which is the part a person acts on.
    if (input.nextStep) {
      y += 52 * k;
      ctx.font = `700 26px ${SANS}`;
      ctx.fillStyle = muted;
      ctx.fillText("NEXT STEP", PAD, y);
      y += 48 * k;
      ctx.font = `400 ${Math.round(38 * k)}px ${SANS}`;
      ctx.fillStyle = ink;
      for (const line of wrap(ctx, input.nextStep, inner)) {
        ctx.fillText(line, PAD, y);
        y += Math.round(50 * k);
      }
    }

    // The council, when the reading has one.
    if (input.council !== null) {
      y += 40 * k;
      ctx.font = `700 26px ${SANS}`;
      ctx.fillStyle = muted;
      ctx.fillText("COUNCIL SCORE", PAD, y);
      ctx.font = `600 60px ${SERIF}`;
      ctx.fillStyle = ink;
      ctx.textAlign = "right";
      ctx.fillText(String(input.council), W - PAD, y + 12);
      ctx.textAlign = "left";
    }

    // Foot: the method that produced it, on a hairline at the bottom by design.
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(PAD, FOOT - 54);
    ctx.lineTo(W - PAD, FOOT - 54);
    ctx.stroke();
    ctx.font = `600 28px ${SANS}`;
    ctx.fillStyle = soft;
    ctx.fillText(input.method, PAD, FOOT);
    return y;
  };

  const limit = FOOT - 96;
  let end = paint(1);
  for (let k = 0.94; end > limit && k > 0.6; k -= 0.06) end = paint(k);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The card could not be drawn."))), "image/png");
  });
}

/** Share the card if the client can, and fall back to downloading the file. */
export async function shareStoryCard(input: StoryCardInput): Promise<"shared" | "downloaded"> {
  const blob = await renderStoryCard(input);
  const file = new File([blob], `astroverse-${input.method.toLowerCase().replace(/\s+/g, "-")}.png`, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    await nav.share({ files: [file], title: "AstroVerse", text: input.headline });
    return "shared";
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(link.href);
  return "downloaded";
}
