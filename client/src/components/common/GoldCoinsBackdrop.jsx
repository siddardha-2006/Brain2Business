import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

/**
 * Full-screen shimmering 3D spinning gold coins rain backdrop for the Bonus Stage.
 * Responds subtly to pointer movement with golden spotlight & coin breeze deflection.
 */
export function GoldCoinsBackdrop() {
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
      y: height * 0.4,
      tx: width * 0.5,
      ty: height * 0.4,
      vx: 0
    };

    const COIN_COUNT = 68;
    const coins = Array.from({ length: COIN_COUNT }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 9 + Math.random() * 11,
      speedY: 1.35 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.45,
      swayPhase: Math.random() * Math.PI * 2,
      spin: Math.random() * Math.PI * 2,
      spinSpeed: 0.045 + Math.random() * 0.065,
      tilt: (Math.random() - 0.5) * 0.5,
      alpha: 0.62 + Math.random() * 0.36
    }));

    const sparkles = Array.from({ length: 34 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + Math.random() * 2.2,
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
      pointer.vx = e.clientX - pointer.tx;
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let t = 0;

    const drawCoin = (c) => {
      const cosSpin = Math.cos(c.spin);
      const scaleX = Math.max(0.16, Math.abs(cosSpin));
      const r = c.radius;

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.tilt);
      ctx.globalAlpha = c.alpha;

      // Coin rim depth
      ctx.fillStyle = "#92400e";
      ctx.beginPath();
      ctx.ellipse(cosSpin >= 0 ? -2.2 : 2.2, 0.8, r * scaleX, r, 0, 0, Math.PI * 2);
      ctx.fill();

      // Main gleaming face
      const faceGrad = ctx.createLinearGradient(-r * scaleX, -r, r * scaleX, r);
      faceGrad.addColorStop(0, "#fef9c3");
      faceGrad.addColorStop(0.35, "#fbbf24");
      faceGrad.addColorStop(0.75, "#f59e0b");
      faceGrad.addColorStop(1, "#b45309");

      ctx.fillStyle = faceGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * scaleX, r, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = 1.25;
      ctx.strokeStyle = "rgba(254, 243, 199, 0.85)";
      ctx.stroke();

      // Embossed inner circle + shine streak when facing forward
      if (scaleX > 0.34) {
        ctx.strokeStyle = "rgba(146, 64, 14, 0.55)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.68 * scaleX, r * 0.68, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
        ctx.beginPath();
        ctx.ellipse(-r * 0.22 * scaleX, -r * 0.25, r * 0.16 * scaleX, r * 0.36, -0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const drawFrame = () => {
      t += 0.016;
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      pointer.vx *= 0.9;

      // Royal obsidian-gold backdrop gradient
      const bg = ctx.createRadialGradient(
        width * 0.5,
        height * 0.25,
        40,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      bg.addColorStop(0, "#241907");
      bg.addColorStop(0.45, "#110c04");
      bg.addColorStop(1, "#070502");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      // Warm golden cursor spotlight
      const halo = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 280);
      halo.addColorStop(0, "rgba(251, 191, 36, 0.2)");
      halo.addColorStop(0.55, "rgba(245, 158, 11, 0.06)");
      halo.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      // Twinkling gold dust sparkles
      for (const s of sparkles) {
        const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * 2.5 + s.phase));
        ctx.fillStyle = `rgba(254, 240, 138, ${(0.55 * tw).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * tw, 0, Math.PI * 2);
        ctx.fill();
      }

      // Falling spinning coins
      for (const c of coins) {
        if (!reducedMotion) {
          c.y += c.speedY;
          c.x += c.vx + Math.sin(t * 1.4 + c.swayPhase) * 0.32;
          c.spin += c.spinSpeed;

          const dx = c.x - pointer.x;
          const dy = c.y - pointer.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < 18000 && dSq > 4) {
            const d = Math.sqrt(dSq);
            c.x += ((dx / d) * (1 - d / 135) * 1.6) + pointer.vx * 0.03;
          }

          if (c.y > height + 28) {
            c.y = -28 - Math.random() * 40;
            c.x = Math.random() * width;
          }
          if (c.x < -30) c.x = width + 25;
          if (c.x > width + 30) c.x = -25;
        }
        drawCoin(c);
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

  return <canvas ref={canvasRef} className="gold-backdrop" aria-hidden="true" />;
}
