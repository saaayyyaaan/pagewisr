"use client";

import { useEffect, useRef } from "react";

type Pt = { x: number; y: number; z: number };

/**
 * Layered browser windows drifting in space: thin white line art,
 * deep blue planes, a single warm light. Canvas 2D with a hand-rolled
 * projection — cheaper than WebGL and the look is line art anyway.
 */
export function WireVisual({ className }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let raf = 0;
    let visible = true;
    let t = reduced ? 1.4 : 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { rootMargin: "240px" },
    );
    io.observe(canvas);

    const project = (p: Pt, ry: number, rx: number, scale: number) => {
      const cy = Math.cos(ry);
      const sy = Math.sin(ry);
      const x = p.x * cy + p.z * sy;
      let z = -p.x * sy + p.z * cy;
      const cx = Math.cos(rx);
      const sx = Math.sin(rx);
      const y = p.y * cx - z * sx;
      z = p.y * sx + z * cx;

      const f = 1500;
      const k = f / (f - z);
      return {
        x: x * k * scale + width / 2,
        y: y * k * scale + height / 2,
      };
    };

    const path = (pts: Pt[], ry: number, rx: number, scale: number) => {
      ctx.beginPath();
      pts.forEach((p, i) => {
        const q = project(p, ry, rx, scale);
        if (i === 0) ctx.moveTo(q.x, q.y);
        else ctx.lineTo(q.x, q.y);
      });
      ctx.closePath();
    };

    const rect = (
      x: number,
      y: number,
      w: number,
      h: number,
      z: number,
      ry: number,
      rx: number,
      scale: number,
      fill?: string,
    ) => {
      path(
        [
          { x, y, z },
          { x: x + w, y, z },
          { x: x + w, y: y + h, z },
          { x, y: y + h, z },
        ],
        ry,
        rx,
        scale,
      );
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
    };

    const drawPanel = (
      z: number,
      ry: number,
      rx: number,
      scale: number,
      alpha: number,
      variant: number,
      lit: boolean,
    ) => {
      const W = 540;
      const H = 350;
      const x0 = -W / 2;
      const y0 = -H / 2;

      ctx.globalAlpha = alpha;

      // plane
      ctx.strokeStyle = "rgba(255,255,255,0.9)";
      ctx.lineWidth = 1;
      ctx.shadowColor = lit ? "rgba(255,90,37,0.5)" : "rgba(255,255,255,0.3)";
      ctx.shadowBlur = lit ? 22 : 12;
      rect(x0, y0, W, H, z, ry, rx, scale, "rgba(8,26,66,0.42)");
      ctx.shadowBlur = 0;

      ctx.strokeStyle = "rgba(255,255,255,0.34)";

      // title bar + dots
      rect(x0, y0, W, 36, z, ry, rx, scale);
      for (let i = 0; i < 3; i++) {
        rect(x0 + 16 + i * 16, y0 + 14, 8, 8, z, ry, rx, scale);
      }

      if (variant === 0) {
        rect(x0 + 26, y0 + 64, 262, 26, z, ry, rx, scale);
        rect(x0 + 26, y0 + 104, 176, 26, z, ry, rx, scale);
        ctx.strokeStyle = "rgba(255,90,37,0.8)";
        rect(x0 + 26, y0 + 156, 116, 30, z, ry, rx, scale);
        ctx.strokeStyle = "rgba(255,255,255,0.34)";
        rect(x0 + 26, y0 + 210, W - 52, 112, z, ry, rx, scale);
      } else if (variant === 1) {
        for (let c = 0; c < 3; c++) {
          rect(x0 + 26 + c * 166, y0 + 64, 148, 124, z, ry, rx, scale);
          rect(x0 + 26 + c * 166, y0 + 202, 98, 12, z, ry, rx, scale);
        }
        rect(x0 + 26, y0 + 236, W - 52, 86, z, ry, rx, scale);
      } else {
        rect(x0 + 26, y0 + 64, 238, 258, z, ry, rx, scale);
        rect(x0 + 282, y0 + 64, 232, 92, z, ry, rx, scale);
        ctx.strokeStyle = "rgba(255,90,37,0.65)";
        rect(x0 + 282, y0 + 170, 232, 68, z, ry, rx, scale);
        ctx.strokeStyle = "rgba(255,255,255,0.34)";
        rect(x0 + 282, y0 + 252, 146, 70, z, ry, rx, scale);
      }

      ctx.globalAlpha = 1;
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      const scale = Math.min(width / 980, height / 660, 1.1) * 0.94;
      const ry = Math.sin(t * 0.16) * 0.38 - 0.2;
      const rx = Math.sin(t * 0.11) * 0.09 + 0.14;

      const layers = 5;
      for (let i = layers - 1; i >= 0; i--) {
        const z = -280 + i * 140 + Math.sin(t * 0.35 + i * 0.8) * 20;
        const alpha = 0.14 + (i / (layers - 1)) * 0.76;
        drawPanel(z, ry, rx, scale, alpha, i % 3, i === layers - 1);
      }

      // corner connectors
      ctx.globalAlpha = 0.16;
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      (
        [
          [-270, -175],
          [270, -175],
          [270, 175],
          [-270, 175],
        ] as [number, number][]
      ).forEach(([cx, cy]) => {
        ctx.beginPath();
        const a = project({ x: cx, y: cy, z: -280 }, ry, rx, scale);
        const b = project({ x: cx, y: cy, z: 280 }, ry, rx, scale);
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
    };

    const loop = () => {
      if (visible && !reduced) t += 0.005;
      render();
      raf = requestAnimationFrame(loop);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />;
}
