import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

/**
 * Full-screen Stage 3 (Hard) obsidian-crimson tactical chessboard perspective grid
 * + rising ember sparks that react to cursor movement.
 */
export function ChessEmberBackdrop() {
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
      y: height * 0.48,
      tx: width * 0.5,
      ty: height * 0.48,
      vx: 0,
      vy: 0
    };

    const EMBER_COUNT = 58;
    const embers = Array.from({ length: EMBER_COUNT }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + Math.random() * 2.4,
      speedY: 0.42 + Math.random() * 1.15,
      driftX: (Math.random() - 0.5) * 0.35,
      phase: Math.random() * Math.PI * 2,
      gold: idx % 4 === 0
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
      pointer.vx = e.clientX - pointer.tx;
      pointer.vy = e.clientY - pointer.ty;
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let t = 0;

    const drawFrame = () => {
      t += 0.016;
      pointer.x += (pointer.tx - pointer.x) * 0.09;
      pointer.y += (pointer.ty - pointer.y) * 0.09;
      pointer.vx *= 0.88;
      pointer.vy *= 0.88;

      const normX = pointer.x / Math.max(1, width) - 0.5;
      const normY = pointer.y / Math.max(1, height) - 0.5;

      // Obsidian abyss base
      const bgGrad = ctx.createRadialGradient(
        pointer.x,
        pointer.y,
        30,
        width * 0.5,
        height * 0.45,
        Math.max(width, height) * 0.82
      );
      bgGrad.addColorStop(0, "rgba(68, 12, 22, 0.55)");
      bgGrad.addColorStop(0.38, "rgba(22, 5, 10, 0.9)");
      bgGrad.addColorStop(1, "#060203");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Tactical crimson cursor aura
      const aura = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 260);
      aura.addColorStop(0, "rgba(239, 68, 68, 0.19)");
      aura.addColorStop(0.5, "rgba(245, 158, 11, 0.06)");
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, width, height);

      // Perspective 3D chessboard floor lines in the lower arena
      const horizonY = height * 0.44 + normY * -26;
      const vanishX = width * 0.5 + normX * 48;
      const floorBottom = height + 40;
      const numCols = 14;
      const spreadBottom = width * 1.95;

      ctx.save();
      ctx.lineWidth = 1;
      for (let i = -numCols; i <= numCols; i++) {
        const ratio = i / numCols;
        const bx = vanishX + ratio * spreadBottom * 0.5;
        const distFade = Math.max(0.05, 0.28 - Math.abs(ratio) * 0.2);
        ctx.strokeStyle = `rgba(239, 68, 68, ${distFade.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(vanishX + ratio * 38, horizonY);
        ctx.lineTo(bx, floorBottom);
        ctx.stroke();
      }

      const numRows = 12;
      for (let r = 1; r <= numRows; r++) {
        const p = Math.pow(r / numRows, 2.05);
        const y = horizonY + p * (floorBottom - horizonY);
        const halfW = 38 + p * spreadBottom * 0.5;
        const alpha = 0.06 + p * 0.22;
        ctx.strokeStyle = `rgba(248, 113, 113, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(vanishX - halfW, y);
        ctx.lineTo(vanishX + halfW, y);
        ctx.stroke();
      }
      ctx.restore();

      // Alternating glowing dark crimson floor squares near center
      ctx.save();
      for (let r = 2; r < numRows; r++) {
        const p1 = Math.pow(r / numRows, 2.05);
        const p2 = Math.pow((r + 1) / numRows, 2.05);
        const y1 = horizonY + p1 * (floorBottom - horizonY);
        const y2 = horizonY + p2 * (floorBottom - horizonY);
        for (let c = -6; c < 6; c++) {
          if ((r + c) % 2 !== 0) continue;
          const rA = c / numCols;
          const rB = (c + 1) / numCols;
          const x1a = vanishX + rA * (38 + p1 * spreadBottom * 0.5);
          const x1b = vanishX + rB * (38 + p1 * spreadBottom * 0.5);
          const x2a = vanishX + rA * (38 + p2 * spreadBottom * 0.5);
          const x2b = vanishX + rB * (38 + p2 * spreadBottom * 0.5);
          ctx.fillStyle = `rgba(220, 38, 38, ${(0.03 + p1 * 0.065).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(x1a, y1);
          ctx.lineTo(x1b, y1);
          ctx.lineTo(x2b, y2);
          ctx.lineTo(x2a, y2);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.restore();

      // Rising ember particles reactive to cursor
      for (const em of embers) {
        if (!reducedMotion) {
          em.y -= em.speedY;
          em.x += em.driftX + Math.sin(t * 1.4 + em.phase) * 0.25;

          const dx = em.x - pointer.x;
          const dy = em.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < 22000 && distSq > 4) {
            const d = Math.sqrt(distSq);
            const push = (1 - d / 148) * 1.35;
            em.x += (dx / d) * push + pointer.vx * 0.04;
            em.y += (dy / d) * push + pointer.vy * 0.04;
          }

          if (em.y < -16) {
            em.y = height + 12;
            em.x = Math.random() * width;
          }
          if (em.x < -20) em.x = width + 16;
          if (em.x > width + 20) em.x = -16;
        }

        const flicker = 0.55 + 0.45 * Math.sin(t * 4 + em.phase);
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
        ctx.fillStyle = em.gold
          ? `rgba(251, 191, 36, ${(0.65 * flicker).toFixed(3)})`
          : `rgba(239, 68, 68, ${(0.72 * flicker).toFixed(3)})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = em.gold ? "rgba(245, 158, 11, 0.85)" : "rgba(239, 68, 68, 0.9)";
        ctx.fill();
        ctx.shadowBlur = 0;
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

  return <canvas ref={canvasRef} className="chess-backdrop" aria-hidden="true" />;
}
