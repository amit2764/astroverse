"use client";

import React, { useEffect, useRef } from "react";

interface Star {
  x: number;
  y: number;
  r: number;
  drift: number;
  twinkle: number;
  phase: number;
}

/**
 * A slow, real-sky feel: stars drift, twinkle and parallax at different depths,
 * with two bodies moving along long elliptical paths. Canvas rather than DOM so a
 * phone does not drop frames. Static for reduced-motion users.
 */
export function UniverseBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    let width = 0;
    let height = 0;
    let stars: Star[] = [];
    let frame = 0;
    let raf = 0;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    function resize() {
      if (!canvas) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round((width * height) / 5200);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.25 + 0.25,
        drift: Math.random() * 0.06 + 0.01,
        twinkle: Math.random() * 0.02 + 0.004,
        phase: Math.random() * Math.PI * 2,
      }));
    }

    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      frame += 1;

      // Stars
      for (const star of stars) {
        const alpha = reduced ? 0.5 : 0.32 + Math.sin(frame * star.twinkle + star.phase) * 0.22;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(110, 90, 203, ${alpha.toFixed(3)})`;
        ctx.fill();
        if (!reduced) {
          star.y += star.drift;
          star.x += star.drift * 0.25;
          if (star.y > height + 2) star.y = -2;
          if (star.x > width + 2) star.x = -2;
        }
      }

      // Two slow bodies on long ellipses
      const t = reduced ? 0 : frame * 0.0009;
      const bodies = [
        { rx: width * 0.62, ry: height * 0.2, cx: width * 0.5, cy: height * 0.32, size: 26, color: "rgba(176, 141, 87, 0.20)" },
        { rx: width * 0.42, ry: height * 0.34, cx: width * 0.5, cy: height * 0.42, size: 15, color: "rgba(110, 90, 203, 0.16)" },
      ];
      for (const body of bodies) {
        const x = body.cx + Math.cos(t * 1.0 + body.size) * body.rx;
        const y = body.cy + Math.sin(t * 1.0 + body.size) * body.ry;
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, body.size * 2.6);
        gradient.addColorStop(0, body.color);
        gradient.addColorStop(1, "rgba(255,255,255,0)");
        ctx.beginPath();
        ctx.arc(x, y, body.size * 2.6, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
      }

      if (!reduced) raf = requestAnimationFrame(draw);
    }

    resize();
    draw();
    const onResize = () => {
      resize();
      if (reduced) draw();
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      style={{ opacity: 0.85 }}
    />
  );
}
