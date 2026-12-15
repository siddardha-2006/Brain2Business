import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

/**
 * Full-screen vibrant animated expedition landscape backdrop for the team Level Map.
 * Renders a luminous twilight aurora sky, layered glowing mountain ridges,
 * cursor-responsive light aura, and drifting golden/emerald fireflies.
 */
export function ExpeditionMapBackdrop() {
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

    const sparks = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.4 + Math.random() * 2.6,
      vy: 0.16 + Math.random() * 0.28,
      phase: Math.random() * Math.PI * 2,
      rgb:
        i % 4 === 0
          ? "52, 211, 153"
          : i % 4 === 1
            ? "56, 189, 248"
            : i % 4 === 2
              ? "244, 114, 182"
              : "251, 191, 36"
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

    const drawRidge = (baseRatio, amp, freq, phase, parallax, fillTop, fillBot, strokeColor) => {
      const pxOffset = ((pointer.x / Math.max(width, 1)) - 0.5) * parallax;
      const baseY = height * baseRatio;
      ctx.beginPath();
      ctx.moveTo(-20, height);
      for (let x = -20; x <= width + 40; x += 28) {
        const nx = (x + pxOffset) / Math.max(width, 1);
        const y =
          baseY -
          Math.sin(nx * Math.PI * freq + phase) * amp -
          Math.cos(nx * Math.PI * (freq * 1.7) - phase * 0.6) * (amp * 0.45);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width + 40, height);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - amp * 1.5, 0, height);
      grad.addColorStop(0, fillTop);
      grad.addColorStop(1, fillBot);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    };

    const drawFrame = () => {
      t += 0.01;
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;

      // Vibrant cosmic emerald-indigo-magenta sky
      const sky = ctx.createLinearGradient(0, 0, width * 0.4, height);
      sky.addColorStop(0, "#0b0729");
      sky.addColorStop(0.42, "#13134a");
      sky.addColorStop(0.76, "#0b2c40");
      sky.addColorStop(1, "#072b28");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      const maxDim = Math.max(width, height);

      // Summit radiant violet-gold crown aura
      const sAura = ctx.createRadialGradient(width * 0.5, height * 0.14, 0, width * 0.5, height * 0.14, maxDim * 0.44);
      sAura.addColorStop(0, "rgba(251, 191, 36, 0.22)");
      sAura.addColorStop(0.45, "rgba(192, 132, 252, 0.14)");
      sAura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = sAura;
      ctx.fillRect(0, 0, width, height);

      // Left vibrant magenta aurora
      const lx = width * (0.18 + Math.sin(t * 0.35) * 0.04);
      const ly = height * (0.45 + Math.cos(t * 0.28) * 0.05);
      const lAura = ctx.createRadialGradient(lx, ly, 0, lx, ly, maxDim * 0.4);
      lAura.addColorStop(0, "rgba(236, 72, 153, 0.2)");
      lAura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = lAura;
      ctx.fillRect(0, 0, width, height);

      // Right aqua-emerald aurora
      const rx = width * (0.82 + Math.cos(t * 0.3) * 0.04);
      const ry = height * (0.58 + Math.sin(t * 0.25) * 0.04);
      const rAura = ctx.createRadialGradient(rx, ry, 0, rx, ry, maxDim * 0.42);
      rAura.addColorStop(0, "rgba(16, 185, 129, 0.22)");
      rAura.addColorStop(0.5, "rgba(56, 189, 248, 0.1)");
      rAura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = rAura;
      ctx.fillRect(0, 0, width, height);

      // Parallax sculpted mountain ridges ascending toward the summit
      drawRidge(
        0.52,
        70,
        1.6,
        0.6 + Math.sin(t * 0.15) * 0.05,
        18,
        "rgba(79, 70, 229, 0.28)",
        "rgba(15, 23, 42, 0.55)",
        "rgba(167, 139, 250, 0.28)"
      );
      drawRidge(
        0.68,
        58,
        2.1,
        2.2 + Math.cos(t * 0.12) * 0.05,
        32,
        "rgba(14, 165, 233, 0.24)",
        "rgba(6, 32, 42, 0.68)",
        "rgba(56, 189, 248, 0.3)"
      );
      drawRidge(
        0.84,
        46,
        2.4,
        4.1,
        48,
        "rgba(16, 185, 129, 0.25)",
        "rgba(4, 24, 22, 0.85)",
        "rgba(52, 211, 153, 0.36)"
      );

      // Interactive pointer gleam
      const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 260);
      halo.addColorStop(0, "rgba(56, 189, 248, 0.12)");
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      // Luminous sparks
      for (const s of sparks) {
        if (!reducedMotion) {
          s.y -= s.vy;
          s.x += Math.sin(t + s.phase) * 0.22;
          if (s.y < -10) {
            s.y = height + 10;
            s.x = Math.random() * width;
          }
        }
        const alpha = 0.3 + 0.55 * Math.sin(t * 2.4 + s.phase);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.rgb}, ${Math.max(0.1, alpha).toFixed(3)})`;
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

  return <canvas ref={canvasRef} className="expedition-backdrop" aria-hidden="true" />;
}
