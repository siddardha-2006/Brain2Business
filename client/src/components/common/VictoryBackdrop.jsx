import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

/**
 * Calm, aesthetic aurora & slow-drifting bokeh backdrop for the Victory Ludo Lounge.
 * Intentionally gentle and uncluttered so players can relax and focus on 5-Player Ludo.
 */
export function VictoryBackdrop() {
  const canvasRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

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

    const orbs = [
      { x: 0.22, y: 0.28, r: 0.34, color: [16, 185, 129], alpha: 0.14, sx: 0.25, sy: 0.18, ph: 0 },
      { x: 0.78, y: 0.26, r: 0.3, color: [59, 130, 246], alpha: 0.11, sx: 0.2, sy: 0.24, ph: 1.7 },
      { x: 0.52, y: 0.78, r: 0.36, color: [245, 158, 11], alpha: 0.09, sx: 0.16, sy: 0.22, ph: 3.1 }
    ];

    const motes = Array.from({ length: 28 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.5 + Math.random() * 2.5,
      speedY: 0.14 + Math.random() * 0.24,
      sway: Math.random() * Math.PI * 2,
      gold: i % 3 === 0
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
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;

      const base = ctx.createLinearGradient(0, 0, 0, height);
      base.addColorStop(0, "#040d12");
      base.addColorStop(0.55, "#061519");
      base.addColorStop(1, "#03090c");
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, width, height);

      // Slow breathing aurora clouds
      const maxDim = Math.max(width, height);
      for (const orb of orbs) {
        const ox = width * (orb.x + Math.sin(t * orb.sx + orb.ph) * 0.045);
        const oy = height * (orb.y + Math.cos(t * orb.sy + orb.ph) * 0.04);
        const rad = maxDim * orb.r;
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, rad);
        g.addColorStop(0, `rgba(${orb.color[0]}, ${orb.color[1]}, ${orb.color[2]}, ${orb.alpha})`);
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }

      // Soft ambient pointer glow
      const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 260);
      halo.addColorStop(0, "rgba(52, 211, 153, 0.08)");
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      // Gentle slow-drifting firefly motes
      for (const m of motes) {
        if (!reducedMotion) {
          m.y -= m.speedY;
          m.x += Math.sin(t * 1.1 + m.sway) * 0.16;
          if (m.y < -10) {
            m.y = height + 10;
            m.x = Math.random() * width;
          }
        }
        const twinkle = 0.35 + 0.45 * Math.sin(t * 2.2 + m.sway);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.gold
          ? `rgba(253, 224, 71, ${twinkle.toFixed(3)})`
          : `rgba(110, 231, 183, ${twinkle.toFixed(3)})`;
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
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className="victory-backdrop" aria-hidden="true" />;
}
