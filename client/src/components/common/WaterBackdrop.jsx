import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const BUBBLES = Array.from({ length: 16 }).map((_, i) => ({
  id: i,
  left: `${5 + ((i * 6.1) % 90)}%`,
  size: 6 + (i % 4) * 4,
  duration: 7 + (i % 5) * 1.6,
  delay: (i % 6) * 0.9
}));

const SPARKLES = Array.from({ length: 18 }).map((_, i) => ({
  id: i,
  left: `${4 + ((i * 5.4) % 92)}%`,
  top: `${8 + ((i * 11.7) % 82)}%`,
  size: 3 + (i % 3) * 2,
  delay: (i % 6) * 0.45
}));

/**
 * Luminous, realistic liquid water backdrop for Stage 2 (Medium).
 * Combines a real-time 2D shallow-water heightfield solver with sunlit
 * sapphire-to-turquoise caustic light, sparkling water glints, and rising bubbles.
 */
export function WaterBackdrop() {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion || !wrapRef.current) return;

      gsap.utils.toArray(".water-bubble").forEach((el, idx) => {
        const meta = BUBBLES[idx];
        gsap.fromTo(
          el,
          { y: "106vh", x: 0, opacity: 0 },
          {
            y: "-10vh",
            x: idx % 2 === 0 ? 18 : -18,
            opacity: 0.55,
            duration: meta.duration,
            delay: meta.delay,
            ease: "sine.inOut",
            repeat: -1
          }
        );
      });

      gsap.utils.toArray(".water-sparkle").forEach((el, idx) => {
        gsap.fromTo(
          el,
          { opacity: 0.1, scale: 0.6 },
          {
            opacity: 0.85,
            scale: 1.35,
            duration: 1.6 + (idx % 4) * 0.45,
            delay: SPARKLES[idx].delay,
            ease: "sine.inOut",
            repeat: -1,
            yoyo: true
          }
        );
      });
    },
    { scope: wrapRef, dependencies: [reducedMotion] }
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const simW = 260;
    const simH = 146;
    canvas.width = simW;
    canvas.height = simH;

    let buf1 = new Float32Array(simW * simH);
    let buf2 = new Float32Array(simW * simH);
    const imgData = ctx.createImageData(simW, simH);
    const pixels = imgData.data;

    const disturb = (gx, gy, radius, strength) => {
      const x0 = Math.max(1, Math.floor(gx - radius));
      const x1 = Math.min(simW - 2, Math.ceil(gx + radius));
      const y0 = Math.max(1, Math.floor(gy - radius));
      const y1 = Math.min(simH - 2, Math.ceil(gy + radius));
      const rSq = radius * radius;

      for (let y = y0; y <= y1; y += 1) {
        const dy = y - gy;
        for (let x = x0; x <= x1; x += 1) {
          const dx = x - gx;
          const dSq = dx * dx + dy * dy;
          if (dSq < rSq) {
            const t = Math.sqrt(dSq) / radius;
            const falloff = 0.5 * (1 + Math.cos(Math.PI * t));
            buf1[y * simW + x] += strength * falloff;
          }
        }
      }
    };

    const renderWaterFrame = (time = 0) => {
      for (let y = 1; y < simH - 1; y += 1) {
        const vNorm = y / simH;
        const rowOffset = y * simW;
        for (let x = 1; x < simW - 1; x += 1) {
          const idx = rowOffset + x;
          const nx = buf1[idx - 1] - buf1[idx + 1];
          const ny = buf1[idx - simW] - buf1[idx + simW];

          // Luminous specular sun-glint on wave slopes
          const slope = nx * 0.52 + ny * 0.72;
          const highlight = Math.max(0, slope);
          const shadow = Math.max(0, -slope);

          // Rich sunlit underwater caustic shimmer
          const c1 = Math.sin(x * 0.065 + time * 0.55 + Math.cos(y * 0.055 - time * 0.42));
          const c2 = Math.cos(y * 0.072 - time * 0.46 + Math.sin(x * 0.05 + time * 0.35));
          const caustic = Math.pow(Math.max(0, (c1 + c2) * 0.5), 2) * 26;

          // Brighter sunlit sapphire-to-turquoise ocean gradient
          const baseR = 6 + (1 - vNorm) * 10 + vNorm * 6;
          const baseG = 38 + (1 - vNorm) * 32 + vNorm * 22;
          const baseB = 88 + (1 - vNorm) * 56 + vNorm * 42;

          const r = Math.min(255, Math.max(0, baseR + highlight * 0.55 - shadow * 0.08 + caustic * 0.5));
          const g = Math.min(255, Math.max(0, baseG + highlight * 0.9 - shadow * 0.16 + caustic * 1.1));
          const b = Math.min(255, Math.max(0, baseB + highlight * 1.1 - shadow * 0.22 + caustic * 1.35));

          const p = idx * 4;
          pixels[p] = r;
          pixels[p + 1] = g;
          pixels[p + 2] = b;
          pixels[p + 3] = 255;
        }
      }

      ctx.putImageData(imgData, 0, 0);
    };

    if (reducedMotion) {
      renderWaterFrame(0);
      return;
    }

    const damping = 0.985;
    let lastDropTime = 0;

    const tick = (time) => {
      const nowMs = performance.now();
      if (nowMs - lastDropTime > 1550) {
        lastDropTime = nowMs;
        const rx = 24 + (Math.sin(time * 1.37) * 0.5 + 0.5) * (simW - 48);
        const ry = 20 + (Math.cos(time * 1.11) * 0.5 + 0.5) * (simH - 40);
        disturb(rx, ry, 4.4, 30);
      }

      for (let y = 1; y < simH - 1; y += 1) {
        const row = y * simW;
        for (let x = 1; x < simW - 1; x += 1) {
          const i = row + x;
          const next =
            (buf1[i - 1] + buf1[i + 1] + buf1[i - simW] + buf1[i + simW]) * 0.5 - buf2[i];
          buf2[i] = next * damping;
        }
      }

      const tmp = buf1;
      buf1 = buf2;
      buf2 = tmp;

      renderWaterFrame(time);
    };

    let lastPtrX = null;
    let lastPtrY = null;

    const toSimCoords = (clientX, clientY) => ({
      gx: (clientX / Math.max(1, window.innerWidth)) * simW,
      gy: (clientY / Math.max(1, window.innerHeight)) * simH
    });

    const onPointerMove = (e) => {
      const { gx, gy } = toSimCoords(e.clientX, e.clientY);
      let moveDist = 6;
      if (lastPtrX !== null && lastPtrY !== null) {
        moveDist = Math.hypot(e.clientX - lastPtrX, e.clientY - lastPtrY);
      }
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;

      const strength = Math.min(38, Math.max(12, moveDist * 0.9));
      disturb(gx, gy, 4.6, strength);
    };

    const onPointerDown = (e) => {
      const { gx, gy } = toSimCoords(e.clientX, e.clientY);
      disturb(gx, gy, 6.4, 78);
    };

    const onCustomDisturb = (e) => {
      if (!e.detail) return;
      const { gx, gy } = toSimCoords(e.detail.clientX, e.detail.clientY);
      disturb(gx, gy, e.detail.radius ?? 6, e.detail.strength ?? 95);
    };

    gsap.ticker.add(tick);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("b2b-water-disturb", onCustomDisturb);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("b2b-water-disturb", onCustomDisturb);
    };
  }, [reducedMotion]);

  return (
    <div ref={wrapRef} className="water-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="water-canvas" />
      <div className="water-surface-sheen" />
      {SPARKLES.map((sp) => (
        <span
          key={sp.id}
          className="water-sparkle"
          style={{
            left: sp.left,
            top: sp.top,
            width: sp.size,
            height: sp.size
          }}
        />
      ))}
      {BUBBLES.map((b) => (
        <span
          key={b.id}
          className="water-bubble"
          style={{
            left: b.left,
            width: b.size,
            height: b.size
          }}
        />
      ))}
    </div>
  );
}
