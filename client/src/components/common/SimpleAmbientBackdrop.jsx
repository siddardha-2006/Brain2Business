import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const PALETTES = {
  hero: {
    baseTop: "#050a0e",
    baseBot: "#08141a",
    orbA: [16, 185, 129],
    orbB: [56, 189, 248],
    halo: "rgba(52, 211, 153, 0.09)",
    mote: "rgba(167, 243, 208, "
  },
  auth: {
    baseTop: "#060c10",
    baseBot: "#091817",
    orbA: [16, 185, 129],
    orbB: [20, 184, 166],
    halo: "rgba(52, 211, 153, 0.08)",
    mote: "rgba(110, 231, 183, "
  },
  admin: {
    baseTop: "#060911",
    baseBot: "#0b1220",
    orbA: [56, 189, 248],
    orbB: [99, 102, 241],
    halo: "rgba(56, 189, 248, 0.07)",
    mote: "rgba(186, 230, 253, "
  }
};

/**
 * Simple, understated ambient backdrop for Landing, Login, and Admin Dashboard pages.
 * Renders gentle breathing gradient orbs, a soft cursor sheen, and sparse slow motes.
 */
export function SimpleAmbientBackdrop({ variant = "auth" }) {
  const canvasRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette = PALETTES[variant] || PALETTES.auth;
    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const pointer = {
      x: width * 0.5,
      y: height * 0.45,
      tx: width * 0.5,
      ty: height * 0.45
    };

    const motes = Array.from({ length: 20 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + Math.random() * 1.8,
      vy: 0.14 + Math.random() * 0.22,
      phase: Math.random() * Math.PI * 2
    }));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const onPointerMove = (e) => {
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let t = 0;

    const drawFrame = () => {
      t += 0.008;
      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, palette.baseTop);
      bg.addColorStop(1, palette.baseBot);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const maxDim = Math.max(width, height);

      // Two calm, gently breathing ambient glows
      const ax = width * (0.24 + Math.sin(t * 0.35) * 0.04);
      const ay = height * (0.26 + Math.cos(t * 0.28) * 0.04);
      const gA = ctx.createRadialGradient(ax, ay, 0, ax, ay, maxDim * 0.38);
      gA.addColorStop(0, `rgba(${palette.orbA[0]}, ${palette.orbA[1]}, ${palette.orbA[2]}, 0.14)`);
      gA.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = gA;
      ctx.fillRect(0, 0, width, height);

      const bx = width * (0.78 + Math.cos(t * 0.3) * 0.04);
      const by = height * (0.76 + Math.sin(t * 0.25) * 0.04);
      const gB = ctx.createRadialGradient(bx, by, 0, bx, by, maxDim * 0.4);
      gB.addColorStop(0, `rgba(${palette.orbB[0]}, ${palette.orbB[1]}, ${palette.orbB[2]}, 0.11)`);
      gB.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = gB;
      ctx.fillRect(0, 0, width, height);

      // Soft cursor sheen
      const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 230);
      halo.addColorStop(0, palette.halo);
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      // Sparse slow floating dust motes
      for (const m of motes) {
        if (!reducedMotion) {
          m.y -= m.vy;
          m.x += Math.sin(t + m.phase) * 0.12;
          if (m.y < -8) {
            m.y = height + 8;
            m.x = Math.random() * width;
          }
        }
        const a = 0.2 + 0.3 * Math.sin(t * 1.8 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `${palette.mote}${a.toFixed(3)})`;
        ctx.fill();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [variant, reducedMotion]);

  return <canvas ref={canvasRef} className="simple-backdrop" aria-hidden="true" />;
}
