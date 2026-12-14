import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const TARGET_TILE_PX = 32;
const MAX_TILES = 1500;

function computeGridDimensions() {
  if (typeof window === "undefined") {
    return { cols: 36, rows: 22 };
  }
  const overscanW = window.innerWidth * 1.06;
  const overscanH = window.innerHeight * 1.06;
  let cols = Math.max(14, Math.ceil(overscanW / TARGET_TILE_PX));
  let rows = Math.max(10, Math.ceil(overscanH / TARGET_TILE_PX));

  while (cols * rows > MAX_TILES) {
    cols = Math.max(14, Math.floor(cols * 0.92));
    rows = Math.max(10, Math.floor(rows * 0.92));
  }
  return { cols, rows };
}

const CUBE_NODES = [
  { id: "cube-tl", top: "9%", left: "5%", size: 44, depth: 1.2, baseRotX: 28, baseRotY: -32 },
  { id: "cube-tr", top: "13%", right: "6%", size: 52, depth: -1.35, baseRotX: -24, baseRotY: 38 },
  { id: "cube-bl", bottom: "11%", left: "6%", size: 48, depth: -1.1, baseRotX: 35, baseRotY: 22 },
  { id: "cube-br", bottom: "10%", right: "5%", size: 40, depth: 1.4, baseRotX: -30, baseRotY: -28 }
];

const GYRO_NODES = [
  { id: "gyro-left", top: "48%", left: "4%", size: 88, depth: 0.95 },
  { id: "gyro-right", top: "44%", right: "4%", size: 98, depth: -1.15 }
];

const PRISM_NODES = [
  { id: "prism-top", top: "7%", left: "52%", size: 28, depth: 1.5 },
  { id: "prism-bot", bottom: "7%", left: "48%", size: 26, depth: -1.45 },
  { id: "prism-mid-l", top: "26%", left: "14%", size: 22, depth: 1.25 },
  { id: "prism-mid-r", bottom: "24%", right: "13%", size: 24, depth: -1.25 }
];

const SATELLITE_ORBITS = [
  { id: "sat-tl", top: "28%", left: "8%", size: 112, depth: -0.9 },
  { id: "sat-br", bottom: "24%", right: "8%", size: 120, depth: 1.05 }
];

const RETICLE_NODES = [
  { id: "ret-1", top: "16%", left: "22%", size: 48, depth: 0.85 },
  { id: "ret-2", top: "18%", right: "21%", size: 46, depth: -0.95 },
  { id: "ret-3", bottom: "16%", left: "21%", size: 46, depth: -0.9 },
  { id: "ret-4", bottom: "18%", right: "22%", size: 48, depth: 0.9 }
];

/**
 * Full-screen GSAP 3D micro-square grid + continuously looping & cursor-reactive
 * 3D cubes, orbital gyro rings, satellite orbits, telemetry reticles, pulse rings,
 * floating prisms, and cursor halo.
 */
export function AnimatedBackdrop({ variant = "default" }) {
  const backdropRef = useRef(null);
  const haloRef = useRef(null);
  const tileRefs = useRef([]);
  const cubeRefs = useRef([]);
  const gyroRefs = useRef([]);
  const prismRefs = useRef([]);
  const satRefs = useRef([]);
  const reticleRefs = useRef([]);
  const pulseWrapRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const [grid, setGrid] = useState(computeGridDimensions);

  useEffect(() => {
    const onResize = () => setGrid(computeGridDimensions());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Continuous ambient loops on every background element
  useGSAP(
    () => {
      if (reducedMotion || !backdropRef.current) return;

      gsap.to(".bg-orb--one", {
        x: 45,
        y: -30,
        scale: 1.12,
        duration: 8,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
      });

      gsap.to(".bg-orb--two", {
        x: -50,
        y: 35,
        scale: 1.15,
        duration: 10,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
      });

      gsap.utils.toArray(".bg-3d-cube__inner").forEach((el, idx) => {
        gsap.to(el, {
          rotationY: idx % 2 === 0 ? "+=360" : "-=360",
          rotationX: idx % 2 === 0 ? "+=180" : "-=180",
          duration: 16 + idx * 3,
          ease: "none",
          repeat: -1
        });
      });

      gsap.utils.toArray(".bg-gyro__ring--outer").forEach((el, idx) => {
        gsap.to(el, {
          rotationZ: idx % 2 === 0 ? "+=360" : "-=360",
          duration: 12 + idx * 4,
          ease: "none",
          repeat: -1
        });
      });

      gsap.utils.toArray(".bg-gyro__ring--inner").forEach((el, idx) => {
        gsap.to(el, {
          rotationX: "+=360",
          rotationY: idx % 2 === 0 ? "-=360" : "+=360",
          duration: 9 + idx * 3,
          ease: "none",
          repeat: -1
        });
      });

      gsap.utils.toArray(".bg-prism__inner").forEach((el, idx) => {
        gsap.to(el, {
          y: idx % 2 === 0 ? -16 : 16,
          rotationY: "+=360",
          duration: 6 + idx * 1.3,
          ease: "none",
          repeat: -1
        });
      });

      // Continuous orbiting satellite tracks
      gsap.utils.toArray(".bg-sat-orbit__track").forEach((el, idx) => {
        gsap.to(el, {
          rotationZ: idx % 2 === 0 ? "+=360" : "-=360",
          duration: 8 + idx * 2.5,
          ease: "none",
          repeat: -1
        });
      });

      // Continuous spinning & breathing telemetry reticles
      gsap.utils.toArray(".bg-reticle__ring").forEach((el, idx) => {
        gsap.to(el, {
          rotation: idx % 2 === 0 ? "+=360" : "-=360",
          duration: 14 + idx * 2,
          ease: "none",
          repeat: -1
        });
        gsap.to(el, {
          scale: 1.18,
          opacity: 0.72,
          duration: 2.2 + idx * 0.4,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true
        });
      });

      // Continuous expanding monochrome radar pulse rings
      gsap.utils.toArray(".bg-pulse-ring").forEach((el, idx) => {
        gsap.fromTo(
          el,
          { scale: 0.35, opacity: 0.32 },
          {
            scale: 1.75,
            opacity: 0,
            duration: 5.4,
            delay: idx * 1.8,
            ease: "power1.out",
            repeat: -1
          }
        );
      });
    },
    { scope: backdropRef, dependencies: [reducedMotion, variant] }
  );

  // Per-square independent GSAP ticker physics + continuous roving wave + cursor reactions
  useEffect(() => {
    if (reducedMotion) return;

    const total = grid.cols * grid.rows;
    const tiles = tileRefs.current.slice(0, total).filter(Boolean);

    const halo = haloRef.current;
    const haloX = halo ? gsap.quickTo(halo, "x", { duration: 0.3, ease: "power3.out" }) : null;
    const haloY = halo ? gsap.quickTo(halo, "y", { duration: 0.3, ease: "power3.out" }) : null;

    const pulseWrap = pulseWrapRef.current;
    const pulseX = pulseWrap ? gsap.quickTo(pulseWrap, "x", { duration: 0.8, ease: "power3.out" }) : null;
    const pulseY = pulseWrap ? gsap.quickTo(pulseWrap, "y", { duration: 0.8, ease: "power3.out" }) : null;
    const pulseRotX = pulseWrap ? gsap.quickTo(pulseWrap, "rotationX", { duration: 0.6, ease: "power2.out" }) : null;
    const pulseRotY = pulseWrap ? gsap.quickTo(pulseWrap, "rotationY", { duration: 0.6, ease: "power2.out" }) : null;

    const makeControllers = (refs, nodes, extra = {}) =>
      refs.current
        .map((el, i) => {
          if (!el || !nodes[i]) return null;
          const ctrl = {
            meta: nodes[i],
            x: gsap.quickTo(el, "x", { duration: extra.posDur ?? 0.6, ease: "power3.out" }),
            y: gsap.quickTo(el, "y", { duration: extra.posDur ?? 0.6, ease: "power3.out" }),
            rotX: gsap.quickTo(el, "rotationX", { duration: 0.5, ease: "power2.out" }),
            rotY: gsap.quickTo(el, "rotationY", { duration: 0.5, ease: "power2.out" })
          };
          if (extra.scale) ctrl.scale = gsap.quickTo(el, "scale", { duration: 0.45, ease: "power2.out" });
          if (extra.rotZ) ctrl.rotZ = gsap.quickTo(el, "rotationZ", { duration: 0.45, ease: "power2.out" });
          return ctrl;
        })
        .filter(Boolean);

    const cubeControllers = makeControllers(cubeRefs, CUBE_NODES, { scale: true });
    const gyroControllers = makeControllers(gyroRefs, GYRO_NODES, { posDur: 0.7 });
    const prismControllers = makeControllers(prismRefs, PRISM_NODES, { posDur: 0.55, rotZ: true });
    const satControllers = makeControllers(satRefs, SATELLITE_ORBITS, { posDur: 0.65, scale: true });
    const reticleControllers = makeControllers(reticleRefs, RETICLE_NODES, { posDur: 0.5, scale: true, rotZ: true });

    let tileStates = [];
    const measureTiles = () => {
      tileStates = tiles.map((el, idx) => {
        const rect = el.getBoundingClientRect();
        const sensitivity = 0.78 + ((idx * 17) % 9) * 0.055;
        return {
          el,
          cx: rect.left + rect.width / 2,
          cy: rect.top + rect.height / 2,
          sensitivity,
          tx: 0,
          ty: 0,
          tz: 0,
          rx: 0,
          ry: 0,
          sc: 1,
          op: 0.24,
          targetTx: 0,
          targetTy: 0,
          targetTz: 0,
          targetRx: 0,
          targetRy: 0,
          targetSc: 1,
          targetOp: 0.24
        };
      });
    };
    measureTiles();

    const awakeTiles = new Set();
    let pointerActive = false;
    let pointerX = window.innerWidth / 2;
    let pointerY = window.innerHeight / 2;
    let lastX = pointerX;
    let lastY = pointerY;
    let velX = 0;
    let velY = 0;

    const onPointerMove = (e) => {
      pointerActive = true;
      pointerX = e.clientX;
      pointerY = e.clientY;
      const dx = Math.max(-42, Math.min(42, pointerX - lastX));
      const dy = Math.max(-42, Math.min(42, pointerY - lastY));
      velX = velX * 0.45 + dx * 0.55;
      velY = velY * 0.45 + dy * 0.55;
      lastX = pointerX;
      lastY = pointerY;

      const speed = Math.min(1, Math.hypot(velX, velY) / 28);
      const nx = (pointerX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (pointerY / Math.max(1, window.innerHeight)) * 2 - 1;

      if (halo && haloX && haloY) {
        haloX(pointerX);
        haloY(pointerY);
        gsap.to(halo, { opacity: 0.48 + speed * 0.32, duration: 0.25, overwrite: "auto" });
      }

      if (pulseWrap) {
        pulseX(nx * 26 + velX * 0.4);
        pulseY(ny * 20 + velY * 0.4);
        pulseRotX(-ny * 14 - velY * 0.5);
        pulseRotY(nx * 14 + velX * 0.5);
      }

      for (const c of cubeControllers) {
        c.x(nx * 36 * c.meta.depth + velX * 0.85 * c.meta.depth);
        c.y(ny * 28 * c.meta.depth + velY * 0.85 * c.meta.depth);
        c.rotX(c.meta.baseRotX - ny * 26 - velY * 1.4);
        c.rotY(c.meta.baseRotY + nx * 30 + velX * 1.4);
        c.scale(1 + speed * 0.18);
      }

      for (const g of gyroControllers) {
        g.x(nx * 28 * g.meta.depth + velX * 0.65);
        g.y(ny * 24 * g.meta.depth + velY * 0.65);
        g.rotX(58 - ny * 24 - velY * 1.2);
        g.rotY(nx * 28 + velX * 1.2);
      }

      for (const p of prismControllers) {
        p.x(nx * 44 * p.meta.depth + velX * 1.1);
        p.y(ny * 34 * p.meta.depth + velY * 1.1);
        p.rotX(-ny * 32 - velY * 1.5);
        p.rotY(nx * 36 + velX * 1.5);
        p.rotZ(45 + velX * 0.7);
      }

      for (const s of satControllers) {
        s.x(nx * 32 * s.meta.depth + velX * 0.7);
        s.y(ny * 24 * s.meta.depth + velY * 0.7);
        s.rotX(52 - ny * 22 - velY * 1.1);
        s.rotY(nx * 26 + velX * 1.1);
        s.scale(1 + speed * 0.14);
      }

      for (const r of reticleControllers) {
        r.x(nx * 24 * r.meta.depth + velX * 0.5);
        r.y(ny * 18 * r.meta.depth + velY * 0.5);
        r.rotX(-ny * 18 - velY * 0.8);
        r.rotY(nx * 18 + velX * 0.8);
        r.rotZ(velX * 0.9);
        r.scale(1 + speed * 0.15);
      }
    };

    const onPointerLeave = () => {
      pointerActive = false;
      velX = 0;
      velY = 0;
      if (halo) gsap.to(halo, { opacity: 0, duration: 0.45 });
      if (pulseWrap) {
        pulseX(0);
        pulseY(0);
        pulseRotX(0);
        pulseRotY(0);
      }

      for (const c of cubeControllers) {
        c.x(0);
        c.y(0);
        c.rotX(c.meta.baseRotX);
        c.rotY(c.meta.baseRotY);
        c.scale(1);
      }
      for (const g of gyroControllers) {
        g.x(0);
        g.y(0);
        g.rotX(58);
        g.rotY(0);
      }
      for (const p of prismControllers) {
        p.x(0);
        p.y(0);
        p.rotX(0);
        p.rotY(0);
        p.rotZ(45);
      }
      for (const s of satControllers) {
        s.x(0);
        s.y(0);
        s.rotX(52);
        s.rotY(0);
        s.scale(1);
      }
      for (const r of reticleControllers) {
        r.x(0);
        r.y(0);
        r.rotX(0);
        r.rotY(0);
        r.rotZ(0);
        r.scale(1);
      }
    };

    const cursorRadius = 175;
    const waveRadius = 165;
    const tick = (time) => {
      velX *= 0.88;
      velY *= 0.88;

      // Continuous autonomous Lissajous wave gliding across the micro-square grid
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      const waveX = w * (0.5 + 0.38 * Math.sin(time * 0.55));
      const waveY = h * (0.5 + 0.36 * Math.cos(time * 0.41));

      for (let i = 0; i < tileStates.length; i += 1) {
        const t = tileStates[i];
        const wOffX = t.cx - waveX;
        const wOffY = t.cy - waveY;
        const wDist = Math.hypot(wOffX, wOffY);

        const cOffX = t.cx - pointerX;
        const cOffY = t.cy - pointerY;
        const cDist = pointerActive ? Math.hypot(cOffX, cOffY) : Infinity;

        if (cDist < cursorRadius || wDist < waveRadius) {
          const cInf = cDist < cursorRadius ? 1 - cDist / cursorRadius : 0;
          const wInf = wDist < waveRadius ? (1 - wDist / waveRadius) * 0.45 : 0;
          const s = t.sensitivity;

          const normCx = cDist < cursorRadius ? cOffX / cursorRadius : 0;
          const normCy = cDist < cursorRadius ? cOffY / cursorRadius : 0;
          const normWx = wDist < waveRadius ? wOffX / waveRadius : 0;
          const normWy = wDist < waveRadius ? wOffY / waveRadius : 0;

          t.targetTx = (velX * 0.38 + normCx * 8) * cInf * s + normWx * 4 * wInf;
          t.targetTy = (velY * 0.38 + normCy * 8) * cInf * s + normWy * 4 * wInf;
          t.targetTz = (32 * cInf + 14 * wInf) * s;
          t.targetRy = (velX * 1.45 + normCx * 28) * cInf * s + normWx * 14 * wInf;
          t.targetRx = (-velY * 1.45 - normCy * 28) * cInf * s - normWy * 14 * wInf;
          t.targetSc = 1 + (0.18 * cInf + 0.08 * wInf) * s;
          t.targetOp = Math.min(0.96, 0.24 + 0.72 * cInf + 0.28 * wInf);
          awakeTiles.add(t);
        } else if (awakeTiles.has(t)) {
          t.targetTx = 0;
          t.targetTy = 0;
          t.targetTz = 0;
          t.targetRx = 0;
          t.targetRy = 0;
          t.targetSc = 1;
          t.targetOp = 0.24;
        }
      }

      if (awakeTiles.size === 0) return;

      const lerp = 0.22;
      awakeTiles.forEach((t) => {
        t.tx += (t.targetTx - t.tx) * lerp;
        t.ty += (t.targetTy - t.ty) * lerp;
        t.tz += (t.targetTz - t.tz) * lerp;
        t.rx += (t.targetRx - t.rx) * lerp;
        t.ry += (t.targetRy - t.ry) * lerp;
        t.sc += (t.targetSc - t.sc) * lerp;
        t.op += (t.targetOp - t.op) * lerp;

        const settled =
          t.targetTz === 0 &&
          Math.abs(t.tz) < 0.15 &&
          Math.abs(t.tx) < 0.08 &&
          Math.abs(t.ty) < 0.08 &&
          Math.abs(t.rx) < 0.2 &&
          Math.abs(t.ry) < 0.2 &&
          Math.abs(t.sc - 1) < 0.005;

        if (settled) {
          t.tx = 0;
          t.ty = 0;
          t.tz = 0;
          t.rx = 0;
          t.ry = 0;
          t.sc = 1;
          t.op = 0.24;
          t.el.style.transform = "";
          t.el.style.opacity = "";
          awakeTiles.delete(t);
        } else {
          t.el.style.transform = `perspective(520px) translate3d(${t.tx.toFixed(2)}px, ${t.ty.toFixed(
            2
          )}px, ${t.tz.toFixed(2)}px) rotateX(${t.rx.toFixed(2)}deg) rotateY(${t.ry.toFixed(
            2
          )}deg) scale(${t.sc.toFixed(3)})`;
          t.el.style.opacity = t.op.toFixed(3);
        }
      });
    };

    gsap.ticker.add(tick);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("resize", measureTiles);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", measureTiles);
      tiles.forEach((el) => {
        el.style.transform = "";
        el.style.opacity = "";
      });
    };
  }, [reducedMotion, variant, grid.cols, grid.rows]);

  const totalTiles = grid.cols * grid.rows;

  return (
    <div
      ref={backdropRef}
      className={`animated-backdrop animated-backdrop--${variant}`}
      aria-hidden="true"
    >
      <div className="bg-orb bg-orb--one" />
      <div className="bg-orb bg-orb--two" />
      <div ref={haloRef} className="bg-cursor-halo" />

      <div className="bg-3d-plane">
        <div
          className="bg-3d-grid"
          style={{
            gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${grid.rows}, minmax(0, 1fr))`
          }}
        >
          {Array.from({ length: totalTiles }).map((_, i) => (
            <div
              key={i}
              ref={(el) => {
                tileRefs.current[i] = el;
              }}
              className="bg-3d-tile"
            />
          ))}
        </div>
      </div>

      {/* Continuously Expanding Pulse Rings (tilt with cursor) */}
      <div ref={pulseWrapRef} className="bg-pulse-wrap">
        <div className="bg-pulse-ring" />
        <div className="bg-pulse-ring" />
        <div className="bg-pulse-ring" />
      </div>

      {/* Multi-face 3D Glass Cubes */}
      {CUBE_NODES.map((cube, idx) => {
        const half = cube.size / 2;
        return (
          <div
            key={cube.id}
            ref={(el) => {
              cubeRefs.current[idx] = el;
            }}
            className="bg-3d-cube"
            style={{
              top: cube.top,
              bottom: cube.bottom,
              left: cube.left,
              right: cube.right,
              width: cube.size,
              height: cube.size
            }}
          >
            <div className="bg-3d-cube__inner">
              <span className="bg-3d-cube__face" style={{ transform: `translateZ(${half}px)` }} />
              <span className="bg-3d-cube__face" style={{ transform: `rotateY(180deg) translateZ(${half}px)` }} />
              <span className="bg-3d-cube__face" style={{ transform: `rotateY(90deg) translateZ(${half}px)` }} />
              <span className="bg-3d-cube__face" style={{ transform: `rotateY(-90deg) translateZ(${half}px)` }} />
              <span className="bg-3d-cube__face" style={{ transform: `rotateX(90deg) translateZ(${half}px)` }} />
              <span className="bg-3d-cube__face" style={{ transform: `rotateX(-90deg) translateZ(${half}px)` }} />
            </div>
          </div>
        );
      })}

      {/* 3D Orbital Gyro Rings */}
      {GYRO_NODES.map((gyro, idx) => (
        <div
          key={gyro.id}
          ref={(el) => {
            gyroRefs.current[idx] = el;
          }}
          className="bg-gyro"
          style={{
            top: gyro.top,
            left: gyro.left,
            right: gyro.right,
            width: gyro.size,
            height: gyro.size
          }}
        >
          <div className="bg-gyro__ring bg-gyro__ring--outer" />
          <div className="bg-gyro__ring bg-gyro__ring--inner" />
          <div className="bg-gyro__core" />
        </div>
      ))}

      {/* Orbiting 3D Satellite Tracks */}
      {SATELLITE_ORBITS.map((sat, idx) => (
        <div
          key={sat.id}
          ref={(el) => {
            satRefs.current[idx] = el;
          }}
          className="bg-sat-orbit"
          style={{
            top: sat.top,
            bottom: sat.bottom,
            left: sat.left,
            right: sat.right,
            width: sat.size,
            height: sat.size
          }}
        >
          <div className="bg-sat-orbit__track">
            <span className="bg-sat-orbit__dot bg-sat-orbit__dot--a" />
            <span className="bg-sat-orbit__dot bg-sat-orbit__dot--b" />
          </div>
        </div>
      ))}

      {/* Spinning & Breathing Telemetry Reticles */}
      {RETICLE_NODES.map((ret, idx) => (
        <div
          key={ret.id}
          ref={(el) => {
            reticleRefs.current[idx] = el;
          }}
          className="bg-reticle"
          style={{
            top: ret.top,
            bottom: ret.bottom,
            left: ret.left,
            right: ret.right,
            width: ret.size,
            height: ret.size
          }}
        >
          <div className="bg-reticle__ring" />
          <span className="bg-reticle__dot" />
        </div>
      ))}

      {/* 3D Floating Prisms */}
      {PRISM_NODES.map((prism, idx) => (
        <div
          key={prism.id}
          ref={(el) => {
            prismRefs.current[idx] = el;
          }}
          className="bg-prism"
          style={{
            top: prism.top,
            bottom: prism.bottom,
            left: prism.left,
            right: prism.right,
            width: prism.size,
            height: prism.size
          }}
        >
          <div className="bg-prism__inner" />
        </div>
      ))}
    </div>
  );
}
