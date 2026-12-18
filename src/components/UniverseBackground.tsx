"use client";

import React, { useEffect, useRef } from "react";

type Star = {
  x: number;
  y: number;
  r: number;
  depth: number; // 0 far … 1 near
  sway: number;
  swayPhase: number;
  twinkle: number;
  phase: number;
  gold: boolean;
};

type Cloud = {
  x: number;
  y: number;
  r: number;
  dx: number;
  dy: number;
  period: number;
  phase: number;
  inner: string;
};

type Group = {
  x: number;
  y: number;
  points: { x: number; y: number; r: number; phase: number }[];
  edges: [number, number][];
  speed: number;
  sway: number;
  phase: number;
  color: string;
};

// The ground is dark bronze everywhere now, so a star keeps one colour whether
// it is high in the sky band or drifted down over the page.
const SKY_BAND = 0.42;
function starInk(_y: number, _height: number, gold: boolean): string {
  const light = document.documentElement.dataset.look === "b";
  if (light) return gold ? "150, 108, 52" : "86, 66, 48";
  return gold ? "255, 224, 170" : "252, 244, 232";
}

const METEOR_CYCLE = 8; // one streak every 8 seconds

/**
 * A sky that is visibly in motion: three depth layers of stars drifting at
 * different speeds, two constellations that travel together with thin links,
 * bright anchors with glow and flares, sliding nebula washes, and a shooting
 * star every few seconds. Pale periwinkle at the top falling to the app's light
 * page colour, so it stays a light app while the sky still reads.
 * Under prefers-reduced-motion it paints one still frame of the same sky.
 */
export function UniverseBackground({ meteor = false }: {
  /** The decorative shooting star. Off by default: it is sky dressing, and on a screen
   *  of body copy it crosses the text it is supposed to sit behind. */
  meteor?: boolean;
} = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let stars: Star[] = [];
    let clouds: Cloud[] = [];
    let groups: Group[] = [];

    const rand = (min: number, max: number) => min + Math.random() * (max - min);

    function build() {
      const density = Math.min(360, Math.max(120, Math.round((width * height) / 1800)));
      stars = Array.from({ length: density }, () => {
        const depth = Math.random();
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          r: 0.5 + depth * 1.9,
          depth,
          sway: rand(0.15, 0.75),
          swayPhase: Math.random() * Math.PI * 2,
          twinkle: rand(0.5, 1.7),
          phase: Math.random() * Math.PI * 2,
          gold: Math.random() < 0.12,
        };
      });

      clouds = [
        { x: width * 0.18, y: height * 0.14, r: Math.max(width, 320) * 0.95, dx: 38, dy: 22, period: 34, phase: 0, inner: "146, 120, 216" },
        { x: width * 0.9, y: height * 0.34, r: Math.max(width, 320) * 0.78, dx: 30, dy: 36, period: 46, phase: 2.1, inner: "188, 158, 226" },
        { x: width * 0.45, y: height * 0.72, r: Math.max(width, 320) * 0.9, dx: 42, dy: 26, period: 41, phase: 4.2, inner: "176, 141, 87" },
        { x: width * 0.72, y: height * 0.02, r: Math.max(width, 320) * 0.62, dx: 24, dy: 18, period: 29, phase: 1.2, inner: "120, 96, 200" },
      ];

      // Two constellations: a bright linked group and a smaller companion.
      const shape = (n: number, spread: number) =>
        Array.from({ length: n }, (_, i) => ({
          x: Math.cos((i / n) * Math.PI * 2 + 0.4) * spread * rand(0.55, 1.15),
          y: Math.sin((i / n) * Math.PI * 2 + 0.9) * spread * rand(0.5, 1.1),
          r: rand(1.5, 2.5),
          phase: Math.random() * Math.PI * 2,
        }));
      const pointsA = shape(5, Math.min(width * 0.17, 62));
      const pointsB = shape(4, Math.min(width * 0.12, 44));
      groups = [
        {
          x: width * 0.3,
          y: height * 0.2,
          points: pointsA,
          edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [1, 4]],
          speed: 34,
          sway: 12,
          phase: 0.6,
          color: "96, 74, 176",
        },
        {
          x: width * 0.76,
          y: height * 0.5,
          points: pointsB,
          edges: [[0, 1], [1, 2], [2, 3]],
          speed: 44,
          sway: 16,
          phase: 2.7,
          color: "176, 141, 87",
        },
      ];
    }

    function resize() {
      if (!canvas) return;
      const nextWidth = canvas.clientWidth;
      const nextHeight = canvas.clientHeight;
      // A repaint for the same box keeps the sky it already has: the stars are laid out at
      // random, so rebuilding them here would deal a new sky every time the ink changed.
      if (nextWidth === width && nextHeight === height && stars.length) return;
      width = nextWidth;
      height = nextHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    /** The sky is a still image, so the expensive half of it (four nebula washes, a milky
     *  band, every star and constellation glow) is drawn once per box and look and then
     *  copied. A copy is a blit; a redraw was 264ms of main thread on a throttled phone, and
     *  it was paid on every theme change even though the theme does not change a pixel of it. */
    const painted = new Map<string, HTMLCanvasElement>();
    function paintKey(): string {
      return `${width}x${height}@${dpr}|${document.documentElement.dataset.look === "b" ? "b" : "a"}`;
    }

    function paint(t: number) {
      if (!ctx) return;
      const key = paintKey();
      const held = painted.get(key);
      if (held) {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(held, 0, 0, width, height);
        return;
      }
      ctx.clearRect(0, 0, width, height);

      // Look A: a window of night at the top of every screen, fading into paper.
      // Look B: the same window at dawn, pale enough to stay paper.
      const look = document.documentElement.dataset.look === "b" ? "b" : "a";
      const wash = ctx.createLinearGradient(0, 0, 0, height * 0.58);
      if (look === "a") {
        wash.addColorStop(0, "rgba(70, 40, 22, 0.95)");
        wash.addColorStop(0.14, "rgba(52, 30, 18, 0.72)");
        wash.addColorStop(0.45, "rgba(38, 22, 14, 0.4)");
        wash.addColorStop(1, "rgba(20, 13, 9, 0)");
      } else {
        wash.addColorStop(0, "rgba(196, 178, 146, 0.42)");
        wash.addColorStop(0.2, "rgba(216, 201, 170, 0.2)");
        wash.addColorStop(1, "rgba(250, 246, 236, 0)");
      }
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, width, height * 0.92);

      // Nebula washes sliding on long, slow paths.
      for (const cloud of clouds) {
        const angle = (t / cloud.period) * Math.PI * 2 + cloud.phase;
        const cx = cloud.x + Math.cos(angle) * cloud.dx;
        const cy = cloud.y + Math.sin(angle * 0.8) * cloud.dy;
        const breathe = 0.9 + Math.sin(angle * 1.3) * 0.1;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, cloud.r * breathe);
        grad.addColorStop(0, `rgba(${cloud.inner}, ${document.documentElement.dataset.look === "b" ? 0.16 : 0.2})`);
        grad.addColorStop(0.45, `rgba(${cloud.inner}, 0.12)`);
        grad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, cloud.r * breathe, 0, Math.PI * 2);
        ctx.fill();
      }

      // A faint milky band for structure.
      ctx.save();
      ctx.translate(width * 0.5, height * 0.44);
      ctx.rotate(-0.42);
      const band = ctx.createLinearGradient(0, -height * 0.16, 0, height * 0.16);
      band.addColorStop(0, "rgba(214, 168, 112, 0)");
      band.addColorStop(0.5, "rgba(214, 168, 112, 0.14)");
      band.addColorStop(1, "rgba(214, 168, 112, 0)");
      ctx.fillStyle = band;
      ctx.fillRect(-width, -height * 0.16, width * 2, height * 0.32);
      ctx.restore();

      // Stars: far ones creep, near ones travel.
      for (const star of stars) {
        const drift = reduced ? 0 : (3 + star.depth * 40) * t;
        const sway = reduced ? 0 : Math.sin(t * star.sway + star.swayPhase) * (4 + star.depth * 14);
        const x = star.x + sway;
        let y = (star.y - drift) % (height + 8);
        if (y < -4) y += height + 8;
        const twinkle = reduced ? 0.6 : 0.55 + Math.sin(t * star.twinkle + star.phase) * 0.4;
        const alpha = (0.52 + star.depth * 0.46) * twinkle;
        const ink = starInk(y, height, star.gold);
        if (star.depth > 0.6) {
          ctx.beginPath();
          ctx.arc(x, y, star.r * 3, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(126, 104, 206, ${(alpha * 0.14).toFixed(3)})`;
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(x, y, star.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${ink}, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      // Constellations travel as a group, links included.
      for (const group of groups) {
        const drift = reduced ? 0 : group.speed * t;
        const sway = reduced ? 0 : Math.sin(t * 0.18 + group.phase) * group.sway;
        let gy = (group.y - drift) % (height + 160);
        if (gy < -120) gy += height + 160;
        const gx = group.x + sway;
        const pos = group.points.map((p, i) => ({
          x: gx + p.x,
          y: gy + p.y,
          r: p.r,
          pulse: reduced ? 0.85 : 0.7 + Math.sin(t * 1.2 + p.phase + i) * 0.3,
        }));

        for (const p of pos) {
          const glowR = p.r * 7 * p.pulse;
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
          glow.addColorStop(0, `rgba(${group.color}, 0.4)`);
          glow.addColorStop(0.4, `rgba(${group.color}, 0.13)`);
          glow.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
          ctx.fill();

          const flare = p.r * 4.6 * p.pulse;
          ctx.strokeStyle = `rgba(${group.color}, ${(0.26 * p.pulse).toFixed(3)})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(p.x - flare, p.y);
          ctx.lineTo(p.x + flare, p.y);
          ctx.moveTo(p.x, p.y - flare);
          ctx.lineTo(p.x, p.y + flare);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * p.pulse, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${starInk(p.y, height, group.color === "176, 141, 87")}, 0.95)`;
          ctx.fill();
        }
      }

      // The shooting star is a CSS element now, so it is composited rather than drawn.

      // Keep what was just drawn, so the next paint for this box and look is a copy.
      const kept = document.createElement("canvas");
      kept.width = canvas!.width;
      kept.height = canvas!.height;
      const kctx = kept.getContext("2d");
      if (kctx) {
        kctx.drawImage(canvas!, 0, 0);
        if (painted.size >= 4) painted.clear();
        painted.set(key, kept);
      }
    }

    // One paint. The sky is a still image after this: the drift, the twinkle and the
    // shooting star are CSS animations on composited layers, so the main thread does no
    // work per frame at all. The moving canvas version held the main thread almost solid
    // on a phone webview (3,964ms of long tasks in a four-second idle window) and that was
    // the app's slowness.
    let repaint = 0;
    function paintOnce() {
      if (repaint) cancelAnimationFrame(repaint);
      repaint = requestAnimationFrame(() => {
        repaint = 0;
        resize();
        paint(0);
      });
    }

    resize();
    paint(0);

    const onResize = () => paintOnce();
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    // Paper, Night and the two looks change the ink of the stars, so a change of either
    // repaints the still sky once. Watching two attributes costs nothing per frame.
    // Only the look changes a pixel of this canvas. Paper and Night are the page's colours,
    // not the sky's, so they no longer trigger a redraw at all.
    const watcher = new MutationObserver(() => paintOnce());
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-look"] });
    return () => {
      if (repaint) cancelAnimationFrame(repaint);
      watcher.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
    };
  }, []);

  return (
    <div aria-hidden className="sky-layer">
      <canvas ref={canvasRef} className="sky-canvas" />
      {meteor ? <span className="sky-meteor" /> : null}
    </div>
  );
}
