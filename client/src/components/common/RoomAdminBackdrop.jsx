import { useEffect, useRef } from "react";
import gsap from "gsap";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

/**
 * Live, vibrant animated 3D backdrop for the Room Admin Coordinator Portal.
 * Renders cosmic plum-indigo silk aurora waves, glowing prism cubes & rings,
 * and pointer-reactive depth lighting.
 */
export function RoomAdminBackdrop() {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const stage3dRef = useRef(null);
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
      ty: height * 0.4
    };

    const motes = Array.from({ length: 42 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.3 + Math.random() * 2.4,
      vy: 0.18 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2,
      hue:
        i % 4 === 0
          ? "244, 114, 182" // neon pink
          : i % 4 === 1
            ? "34, 211, 238" // electric cyan
            : i % 4 === 2
              ? "192, 132, 252" // vivid violet
              : "251, 191, 36" // warm gold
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

    const drawRibbon = (yRatio, amplitude, freq, speed, phase, colorStops) => {
      const baseY = height * yRatio;
      ctx.beginPath();
      ctx.moveTo(0, height);
      for (let x = 0; x <= width + 32; x += 32) {
        const normX = x / Math.max(width, 1);
        const wave =
          Math.sin(normX * freq * Math.PI + t * speed + phase) * amplitude +
          Math.cos(normX * (freq * 0.6) * Math.PI - t * (speed * 0.72) + phase) * (amplitude * 0.5);
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(width + 32, height);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - amplitude * 1.6, 0, height);
      colorStops.forEach(([stop, color]) => grad.addColorStop(stop, color));
      ctx.fillStyle = grad;
      ctx.fill();
    };

    const drawFrame = () => {
      t += 0.011;
      pointer.x += (pointer.tx - pointer.x) * 0.055;
      pointer.y += (pointer.ty - pointer.y) * 0.055;

      // Rich cosmic violet-plum to midnight gradient
      const bg = ctx.createLinearGradient(0, 0, width * 0.4, height);
      bg.addColorStop(0, "#090418");
      bg.addColorStop(0.5, "#13082b");
      bg.addColorStop(1, "#091128");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      const maxDim = Math.max(width, height);

      // Vivid magenta-rose aurora glow (top-left)
      const ax = width * (0.18 + Math.sin(t * 0.34) * 0.06);
      const ay = height * (0.2 + Math.cos(t * 0.28) * 0.05);
      const haloA = ctx.createRadialGradient(ax, ay, 0, ax, ay, maxDim * 0.44);
      haloA.addColorStop(0, "rgba(236, 72, 153, 0.2)");
      haloA.addColorStop(0.5, "rgba(168, 85, 247, 0.08)");
      haloA.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = haloA;
      ctx.fillRect(0, 0, width, height);

      // Electric cyan-aqua glow (top-right)
      const bx = width * (0.84 + Math.cos(t * 0.3) * 0.06);
      const by = height * (0.24 + Math.sin(t * 0.24) * 0.05);
      const haloB = ctx.createRadialGradient(bx, by, 0, bx, by, maxDim * 0.42);
      haloB.addColorStop(0, "rgba(34, 211, 238, 0.19)");
      haloB.addColorStop(0.5, "rgba(99, 102, 241, 0.08)");
      haloB.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = haloB;
      ctx.fillRect(0, 0, width, height);

      // Warm golden-amber horizon bloom (bottom-center)
      const cx = width * (0.5 + Math.sin(t * 0.22) * 0.08);
      const cy = height * 0.88;
      const haloC = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxDim * 0.4);
      haloC.addColorStop(0, "rgba(245, 158, 11, 0.12)");
      haloC.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = haloC;
      ctx.fillRect(0, 0, width, height);

      // Iridescent flowing aurora curtains
      drawRibbon(0.56, 46, 2.3, 0.95, 0.3, [
        [0, "rgba(236, 72, 153, 0.11)"],
        [0.4, "rgba(168, 85, 247, 0.06)"],
        [1, "rgba(9, 4, 24, 0)"]
      ]);
      drawRibbon(0.68, 38, 2.9, 1.2, 2.0, [
        [0, "rgba(34, 211, 238, 0.11)"],
        [0.45, "rgba(99, 102, 241, 0.05)"],
        [1, "rgba(9, 4, 24, 0)"]
      ]);

      // Perspective 3D synth-grid horizon
      ctx.save();
      ctx.strokeStyle = "rgba(232, 121, 249, 0.08)";
      ctx.lineWidth = 1;
      const horizonY = height * 0.64;
      const vanishX = width * 0.5 + (pointer.x - width * 0.5) * 0.055;
      for (let i = -9; i <= 9; i++) {
        ctx.beginPath();
        ctx.moveTo(vanishX + i * 36, horizonY);
        ctx.lineTo(vanishX + i * 220, height);
        ctx.stroke();
      }
      for (let row = 0; row < 7; row++) {
        const frac = (row / 7) ** 1.65;
        const y = horizonY + frac * (height - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // Interactive pointer prism aura
      const cursorGlow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 280);
      cursorGlow.addColorStop(0, "rgba(244, 114, 182, 0.13)");
      cursorGlow.addColorStop(0.5, "rgba(34, 211, 238, 0.06)");
      cursorGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = cursorGlow;
      ctx.fillRect(0, 0, width, height);

      // Luminous floating sparks
      for (const m of motes) {
        if (!reducedMotion) {
          m.y -= m.vy;
          m.x += Math.sin(t + m.phase) * 0.2;
          if (m.y < -10) {
            m.y = height + 10;
            m.x = Math.random() * width;
          }
        }
        const alpha = 0.28 + 0.45 * Math.sin(t * 2.2 + m.phase);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${m.hue}, ${Math.max(0.08, alpha).toFixed(3)})`;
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

  // GSAP 3D floating iridescent prisms + cursor parallax
  useEffect(() => {
    if (reducedMotion || !rootRef.current) return;

    const ctx = gsap.context(() => {
      gsap.to(".ra-float-cube--one", {
        rotateX: 360,
        rotateY: 360,
        duration: 24,
        repeat: -1,
        ease: "none"
      });
      gsap.to(".ra-float-cube--two", {
        rotateY: -360,
        rotateZ: 360,
        duration: 30,
        repeat: -1,
        ease: "none"
      });
      gsap.to(".ra-float-cube--three", {
        rotateX: -360,
        rotateZ: 180,
        duration: 26,
        repeat: -1,
        ease: "none"
      });
      gsap.to(".ra-orbit-ring--one", {
        rotateZ: 360,
        duration: 36,
        repeat: -1,
        ease: "none"
      });
      gsap.to(".ra-orbit-ring--two", {
        rotateZ: -360,
        duration: 30,
        repeat: -1,
        ease: "none"
      });
    }, rootRef);

    const stage = stage3dRef.current;
    const rx = stage ? gsap.quickTo(stage, "rotateX", { duration: 0.85, ease: "power2.out" }) : null;
    const ry = stage ? gsap.quickTo(stage, "rotateY", { duration: 0.85, ease: "power2.out" }) : null;

    const handleMove = (e) => {
      if (!rx || !ry) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      ry(nx * 6.5);
      rx(-ny * 5.2);
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handleMove);
      ctx.revert();
    };
  }, [reducedMotion]);

  return (
    <div ref={rootRef} className="room-admin-backdrop" aria-hidden="true">
      <canvas ref={canvasRef} className="room-admin-backdrop__canvas" />

      <div ref={stage3dRef} className="room-admin-backdrop__3d">
        <div className="ra-float-wrap ra-float-wrap--one">
          <div className="ra-float-cube ra-float-cube--one">
            <span className="ra-face ra-face--front" />
            <span className="ra-face ra-face--back" />
            <span className="ra-face ra-face--right" />
            <span className="ra-face ra-face--left" />
            <span className="ra-face ra-face--top" />
            <span className="ra-face ra-face--bottom" />
          </div>
        </div>

        <div className="ra-float-wrap ra-float-wrap--two">
          <div className="ra-float-cube ra-float-cube--two">
            <span className="ra-face ra-face--front" />
            <span className="ra-face ra-face--back" />
            <span className="ra-face ra-face--right" />
            <span className="ra-face ra-face--left" />
            <span className="ra-face ra-face--top" />
            <span className="ra-face ra-face--bottom" />
          </div>
        </div>

        <div className="ra-float-wrap ra-float-wrap--three">
          <div className="ra-float-cube ra-float-cube--three">
            <span className="ra-face ra-face--front" />
            <span className="ra-face ra-face--back" />
            <span className="ra-face ra-face--right" />
            <span className="ra-face ra-face--left" />
            <span className="ra-face ra-face--top" />
            <span className="ra-face ra-face--bottom" />
          </div>
        </div>

        <div className="ra-orbit-ring ra-orbit-ring--one" />
        <div className="ra-orbit-ring ra-orbit-ring--two" />
      </div>
    </div>
  );
}
