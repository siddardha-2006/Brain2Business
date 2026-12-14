import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const FISH_SPECIES = [
  {
    id: "clown",
    name: "Clownfish",
    scale: 0.92,
    speed: 68,
    tailPivot: "20 24",
    tailPath: "M 22 24 L 6 13 C 9 20, 9 28, 6 35 Z",
    tailColor: "#fb923c",
    bodyPath: "M 19 24 C 26 9, 54 9, 68 24 C 54 39, 26 39, 19 24 Z",
    finPath: "M 36 12 C 41 4, 49 6, 48 13 Z",
    finColor: "#ea580c",
    stripes: [
      "M 34 12 C 37 20, 37 28, 34 36 L 40 36 C 43 28, 43 20, 40 12 Z",
      "M 51 14 C 53 20, 53 28, 51 34 L 56 33 C 57 27, 57 21, 56 15 Z"
    ],
    stripeColor: "#ffffff",
    grad: ["#ffedd5", "#fb923c", "#ea580c"],
    eye: { cx: 59, cy: 20 }
  },
  {
    id: "angel",
    name: "Coral Angelfish",
    scale: 1.05,
    speed: 58,
    tailPivot: "22 24",
    tailPath: "M 24 24 L 8 10 L 13 24 L 8 38 Z",
    tailColor: "#f472b6",
    bodyPath: "M 20 24 C 30 3, 52 2, 66 24 C 52 46, 30 45, 20 24 Z",
    finPath: "M 32 7 L 42 1 L 46 11 Z",
    finColor: "#db2777",
    stripes: [
      "M 36 6 L 41 6 L 41 42 L 36 42 Z",
      "M 49 10 L 53 12 L 53 36 L 49 38 Z"
    ],
    stripeColor: "rgba(253, 242, 248, 0.72)",
    grad: ["#fbcfe8", "#ec4899", "#9d174d"],
    eye: { cx: 56, cy: 20 }
  },
  {
    id: "koi",
    name: "Golden Koi",
    scale: 1.12,
    speed: 72,
    tailPivot: "20 24",
    tailPath: "M 22 24 C 12 10, 2 10, 4 19 C 10 23, 10 25, 4 29 C 2 38, 12 38, 22 24 Z",
    tailColor: "#fde047",
    bodyPath: "M 18 24 C 28 11, 56 12, 72 24 C 56 36, 28 37, 18 24 Z",
    finPath: "M 36 14 L 48 6 L 52 15 Z",
    finColor: "#f59e0b",
    stripes: [
      "M 29 17 C 35 14, 42 18, 39 25 C 34 29, 28 24, 29 17 Z",
      "M 48 19 C 53 16, 58 20, 56 26 C 51 28, 47 24, 48 19 Z"
    ],
    stripeColor: "#ef4444",
    grad: ["#fef9c3", "#facc15", "#eab308"],
    eye: { cx: 63, cy: 21 }
  },
  {
    id: "tang",
    name: "Royal Tang",
    scale: 0.96,
    speed: 78,
    tailPivot: "22 24",
    tailPath: "M 23 24 L 6 12 L 10 24 L 6 36 Z",
    tailColor: "#facc15",
    bodyPath: "M 20 24 C 28 8, 55 9, 68 24 C 55 39, 28 40, 20 24 Z",
    finPath: "M 32 11 C 42 4, 52 6, 54 14 Z",
    finColor: "#1d4ed8",
    stripes: ["M 29 21 C 39 17, 50 18, 57 24 C 49 28, 39 29, 29 25 Z"],
    stripeColor: "#0f172a",
    grad: ["#93c5fd", "#2563eb", "#1e3a8a"],
    eye: { cx: 59, cy: 20 }
  },
  {
    id: "tetra",
    name: "Neon Dartfish",
    scale: 0.84,
    speed: 92,
    tailPivot: "18 24",
    tailPath: "M 20 24 L 5 14 L 10 24 L 5 34 Z",
    tailColor: "#f43f5e",
    bodyPath: "M 16 24 C 26 14, 56 14, 72 24 C 56 34, 26 34, 16 24 Z",
    finPath: "M 38 15 L 45 8 L 49 16 Z",
    finColor: "#22d3ee",
    stripes: ["M 24 22 L 62 22 L 60 25 L 24 25 Z"],
    stripeColor: "#67e8f9",
    grad: ["#cffafe", "#06b6d4", "#0e7490"],
    eye: { cx: 63, cy: 22 }
  },
  {
    id: "parrot",
    name: "Emerald Parrotfish",
    scale: 1.02,
    speed: 64,
    tailPivot: "20 24",
    tailPath: "M 22 24 L 5 10 C 11 19, 11 29, 5 38 Z",
    tailColor: "#2dd4bf",
    bodyPath: "M 18 24 C 26 8, 54 8, 69 24 C 54 40, 26 40, 18 24 Z",
    finPath: "M 30 11 L 52 5 L 54 14 Z",
    finColor: "#10b981",
    stripes: [
      "M 33 13 C 38 19, 38 29, 33 35 L 38 35 C 43 29, 43 19, 38 13 Z",
      "M 46 13 C 50 19, 50 29, 46 35 L 50 34 C 54 28, 54 20, 50 14 Z"
    ],
    stripeColor: "#fed7aa",
    grad: ["#a7f3d0", "#10b981", "#047857"],
    eye: { cx: 60, cy: 20 }
  },
  {
    id: "betta",
    name: "Violet Betta",
    scale: 0.98,
    speed: 60,
    tailPivot: "24 24",
    tailPath: "M 25 24 C 14 6, 2 7, 3 18 C 8 22, 8 26, 3 30 C 2 41, 14 42, 25 24 Z",
    tailColor: "#c084fc",
    bodyPath: "M 21 24 C 30 12, 54 12, 68 24 C 54 36, 30 36, 21 24 Z",
    finPath: "M 32 13 C 39 2, 50 3, 52 14 Z",
    finColor: "#9333ea",
    stripes: ["M 31 24 C 38 18, 48 18, 56 24 C 48 30, 38 30, 31 24 Z"],
    stripeColor: "rgba(243, 232, 255, 0.45)",
    grad: ["#e9d5ff", "#a855f7", "#6b21a8"],
    eye: { cx: 59, cy: 21 }
  }
];

const FISH_COUNT = FISH_SPECIES.length;

function createFish(idx, w, h) {
  const species = FISH_SPECIES[idx % FISH_SPECIES.length];
  const angle = (idx * 1.37 + 0.4) % (Math.PI * 2);
  return {
    id: idx,
    species,
    x: w * (0.14 + ((idx * 0.13) % 0.72)),
    y: h * (0.18 + ((idx * 0.17) % 0.68)),
    angle,
    targetAngle: angle,
    nextTurnAt: performance.now() + 900 + idx * 500,
    speed: species.speed,
    vx: Math.cos(angle) * species.speed,
    vy: Math.sin(angle) * species.speed,
    jumpStartY: 0,
    scale: species.scale,
    jumping: false,
    caught: false,
    hookedProgress: 0,
    nextJumpAt: performance.now() + 1600 + idx * 1100,
    phase: idx * 1.25
  };
}

/**
 * Free-roaming, jumping multi-species fish and toggleable Fishing Stick for Stage 2.
 */
export function WaterFishAndRod({ phase = "board" }) {
  const [rodActive, setRodActive] = useState(false);
  const [caughtCount, setCaughtCount] = useState(0);
  const [catchToast, setCatchToast] = useState(null);

  const fishRefs = useRef([]);
  const tailRefs = useRef([]);
  const rodSvgRef = useRef(null);
  const rodPathRef = useRef(null);
  const linePathRef = useRef(null);
  const hookRef = useRef(null);

  const rodActiveRef = useRef(rodActive);
  const phaseRef = useRef(phase);
  rodActiveRef.current = rodActive;
  phaseRef.current = phase;

  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;

    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 720;
    const fishes = Array.from({ length: FISH_COUNT }).map((_, i) => createFish(i, w, h));

    let ptrX = w * 0.72;
    let ptrY = h * 0.62;
    let lureX = ptrX;
    let lureY = ptrY + 46;
    let lureVx = 0;
    let lureVy = 0;

    const onPointerMove = (e) => {
      ptrX = e.clientX;
      ptrY = e.clientY;
    };

    const splashWater = (x, y, radius = 4.5, strength = 75) => {
      window.dispatchEvent(
        new CustomEvent("b2b-water-disturb", {
          detail: { clientX: x, clientY: y, radius, strength }
        })
      );
    };

    const resetFish = (f, winW, winH, delayMs = 1800) => {
      const fromLeft = Math.random() > 0.5;
      f.x = fromLeft ? 45 : winW - 45;
      f.y = winH * (0.18 + Math.random() * 0.68);
      f.angle = fromLeft ? (Math.random() - 0.5) * 1.1 : Math.PI + (Math.random() - 0.5) * 1.1;
      f.targetAngle = f.angle;
      f.speed = f.species.speed + Math.random() * 22;
      f.vx = Math.cos(f.angle) * f.speed;
      f.vy = Math.sin(f.angle) * f.speed;
      f.jumping = false;
      f.caught = false;
      f.hookedProgress = 0;
      f.nextTurnAt = performance.now() + 1200 + Math.random() * 2000;
      f.nextJumpAt = performance.now() + delayMs + Math.random() * 3200;
    };

    let lastTime = performance.now();
    let toastTimer = null;

    const tick = (gsapTime) => {
      const now = performance.now();
      const dt = Math.min(0.045, Math.max(0.005, (now - lastTime) / 1000));
      lastTime = now;

      const winW = window.innerWidth || 1280;
      const winH = window.innerHeight || 720;

      const isRodVisible = rodActiveRef.current && phaseRef.current === "board";
      if (isRodVisible && rodPathRef.current && linePathRef.current && hookRef.current) {
        const anchorX = winW - 24;
        const anchorY = winH - 18;

        const tipX = Math.max(40, Math.min(winW - 60, ptrX + 38));
        const tipY = Math.max(36, Math.min(winH - 80, ptrY - 72));
        const ctrlX = (anchorX + tipX) * 0.5 + 28;
        const ctrlY = (anchorY + tipY) * 0.5 - 48;

        rodPathRef.current.setAttribute(
          "d",
          `M ${anchorX} ${anchorY} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${tipX.toFixed(
            1
          )} ${tipY.toFixed(1)}`
        );

        const targetLureX = tipX - 38;
        const targetLureY = tipY + 78 + Math.sin(gsapTime * 2.5) * 4;
        const ax = (targetLureX - lureX) * 18 - lureVx * 5.2;
        const ay = (targetLureY - lureY) * 18 - lureVy * 5.2;
        lureVx += ax * dt;
        lureVy += ay * dt;
        lureX += lureVx * dt;
        lureY += lureVy * dt;

        const lineMidX = (tipX + lureX) * 0.5 - lureVx * 0.05;
        const lineMidY = (tipY + lureY) * 0.5 + 10;
        linePathRef.current.setAttribute(
          "d",
          `M ${tipX.toFixed(1)} ${tipY.toFixed(1)} Q ${lineMidX.toFixed(1)} ${lineMidY.toFixed(
            1
          )} ${lureX.toFixed(1)} ${lureY.toFixed(1)}`
        );

        hookRef.current.setAttribute(
          "transform",
          `translate(${lureX.toFixed(1)}, ${lureY.toFixed(1)}) rotate(${Math.max(
            -25,
            Math.min(25, -lureVx * 0.08)
          ).toFixed(1)})`
        );
      }

      const marginX = 56;
      const minY = 92;
      const maxY = Math.max(minY + 80, winH - 56);

      for (let i = 0; i < fishes.length; i += 1) {
        const f = fishes[i];
        const el = fishRefs.current[i];
        const tailEl = tailRefs.current[i];
        if (!el) continue;

        if (f.caught) {
          f.hookedProgress += dt * 2.2;
          const t = Math.min(1, f.hookedProgress);
          const pullX = f.x + (lureX - f.x) * t;
          const pullY = f.y + (lureY - 60 - f.y) * t;
          const spin = Math.sin(t * 24) * 18;
          el.style.transform = `translate3d(${pullX.toFixed(1)}px, ${pullY.toFixed(
            1
          )}px, 0) rotate(${(-75 * t + spin).toFixed(1)}deg) scale(${(
            f.scale *
            (1 - t * 0.35)
          ).toFixed(2)})`;
          el.style.opacity = String(Math.max(0, 1 - t * 1.05));

          if (t >= 1) {
            resetFish(f, winW, winH, 1600);
          }
          continue;
        }

        if (isRodVisible) {
          const distToHook = Math.hypot(f.x - lureX, f.y - lureY);
          if (distToHook < 48) {
            f.caught = true;
            f.hookedProgress = 0;
            splashWater(f.x, f.y, 6, 120);
            setCaughtCount((c) => c + 1);
            setCatchToast({
              x: f.x,
              y: f.y - 24,
              label: `Caught ${f.species.name}!`,
              id: Date.now() + i
            });
            if (toastTimer) window.clearTimeout(toastTimer);
            toastTimer = window.setTimeout(() => setCatchToast(null), 1250);
            continue;
          }
        }

        // Trigger realistic jump out of the water from wherever the fish is swimming
        if (
          !f.jumping &&
          now >= f.nextJumpAt &&
          f.x > winW * 0.14 &&
          f.x < winW * 0.86 &&
          f.y > winH * 0.28 &&
          f.y < winH * 0.86
        ) {
          f.jumping = true;
          f.jumpStartY = f.y;
          const horizSign = Math.cos(f.angle) >= 0 ? 1 : -1;
          f.vx = horizSign * Math.max(48, Math.abs(Math.cos(f.angle) * f.speed * 1.35));
          f.vy = -(280 + (i % 3) * 45);
          splashWater(f.x, f.y, 5, 95);
        }

        let headingAngle = f.angle;

        if (f.jumping) {
          const gravity = 520;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.vy += gravity * dt;
          headingAngle = Math.atan2(f.vy, f.vx);

          if (f.y >= f.jumpStartY && f.vy > 0) {
            f.y = f.jumpStartY;
            f.jumping = false;
            f.angle = Math.atan2(0.15, f.vx);
            f.targetAngle = f.angle + (Math.random() - 0.5) * 1.1;
            f.nextJumpAt = now + 2600 + Math.random() * 4200;
            splashWater(f.x, f.y, 5.2, 105);
          }
        } else {
          // Organic 2D wandering: periodically pick a new curving heading anywhere in water
          if (now >= f.nextTurnAt) {
            f.nextTurnAt = now + 1300 + Math.random() * 2400;
            f.targetAngle = f.angle + (Math.random() - 0.5) * 1.9;
          }

          // Gently steer away from cursor ripples if swimming close (unless rod lure attracts)
          if (!isRodVisible) {
            const cDx = f.x - ptrX;
            const cDy = f.y - ptrY;
            const cDist = Math.hypot(cDx, cDy);
            if (cDist < 120 && cDist > 1) {
              f.targetAngle = Math.atan2(cDy, cDx);
            }
          }

          // Soft steering away from viewport edges so fish roam freely everywhere inside the water
          if (f.x < marginX) {
            f.targetAngle = (Math.random() - 0.5) * 1.1;
          } else if (f.x > winW - marginX) {
            f.targetAngle = Math.PI + (Math.random() - 0.5) * 1.1;
          }
          if (f.y < minY) {
            f.targetAngle = Math.PI * 0.5 + (Math.random() - 0.5) * 1.2;
          } else if (f.y > maxY) {
            f.targetAngle = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.2;
          }

          // Shortest-angle smooth turn interpolation
          let diff = f.targetAngle - f.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          f.angle += diff * Math.min(1, dt * 2.4);

          const weave = Math.sin(gsapTime * 2.8 + f.phase) * 0.14;
          headingAngle = f.angle + weave;

          f.vx = Math.cos(headingAngle) * f.speed;
          f.vy = Math.sin(headingAngle) * f.speed;
          f.x += f.vx * dt;
          f.y += f.vy * dt;

          // Safety clamp inside screen bounds
          f.x = Math.max(24, Math.min(winW - 24, f.x));
          f.y = Math.max(54, Math.min(winH - 28, f.y));
        }

        const deg = (headingAngle * 180) / Math.PI;
        // Keep dorsal fin upright even when swimming leftward
        const flipY = Math.cos(headingAngle) < 0 ? -1 : 1;

        el.style.transform = `translate3d(${f.x.toFixed(1)}px, ${f.y.toFixed(
          1
        )}px, 0) rotate(${deg.toFixed(1)}deg) scaleY(${flipY}) scale(${(
          f.scale * (f.jumping ? 1.14 : 1)
        ).toFixed(3)})`;
        el.style.opacity = f.jumping ? "0.98" : "0.78";
        el.style.filter = f.jumping
          ? "drop-shadow(0 8px 16px rgba(186, 230, 253, 0.45))"
          : "blur(0.35px)";

        if (tailEl) {
          const wag = Math.sin(gsapTime * (f.jumping ? 16 : 9) + f.phase) * 18;
          tailEl.setAttribute("transform", `rotate(${wag.toFixed(1)} ${f.species.tailPivot})`);
        }
      }
    };

    gsap.ticker.add(tick);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onPointerMove);
      if (toastTimer) window.clearTimeout(toastTimer);
    };
  }, [reducedMotion]);

  return (
    <>
      <div className="water-fish-layer" aria-hidden="true">
        {FISH_SPECIES.map((sp, i) => (
          <svg
            key={sp.id}
            ref={(el) => {
              fishRefs.current[i] = el;
            }}
            viewBox="0 0 80 48"
            className="water-fish"
          >
            <defs>
              <linearGradient id={`fish-grad-${sp.id}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={sp.grad[0]} />
                <stop offset="52%" stopColor={sp.grad[1]} />
                <stop offset="100%" stopColor={sp.grad[2]} />
              </linearGradient>
            </defs>

            <g
              ref={(el) => {
                tailRefs.current[i] = el;
              }}
            >
              <path d={sp.tailPath} fill={sp.tailColor} opacity="0.92" />
            </g>

            <path d={sp.finPath} fill={sp.finColor} opacity="0.92" />

            <path
              d={sp.bodyPath}
              fill={`url(#fish-grad-${sp.id})`}
              stroke="rgba(255, 255, 255, 0.65)"
              strokeWidth="1.1"
            />

            {sp.stripes.map((d, sIdx) => (
              <path key={sIdx} d={d} fill={sp.stripeColor} opacity="0.9" />
            ))}

            <circle cx={sp.eye.cx} cy={sp.eye.cy} r="2.3" fill="#041226" />
            <circle cx={sp.eye.cx + 0.7} cy={sp.eye.cy - 0.6} r="0.8" fill="#ffffff" />
          </svg>
        ))}

        {catchToast && (
          <div
            key={catchToast.id}
            className="fish-catch-toast"
            style={{ left: catchToast.x, top: catchToast.y }}
          >
            {catchToast.label}
          </div>
        )}

        {rodActive && phase === "board" && (
          <svg ref={rodSvgRef} className="fishing-rod-overlay">
            <path
              ref={linePathRef}
              fill="none"
              stroke="rgba(224, 242, 254, 0.78)"
              strokeWidth="1.5"
              strokeDasharray="3 2"
            />
            <path
              ref={rodPathRef}
              fill="none"
              stroke="#bae6fd"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <g ref={hookRef}>
              <circle cx="0" cy="0" r="6" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
              <path
                d="M 0 6 L 0 15 C 0 19, -6 19, -6 15"
                fill="none"
                stroke="#e0f2fe"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          </svg>
        )}
      </div>

      {phase === "board" && (
        <div className="fishing-dock">
          <button
            type="button"
            className={`fishing-toggle ${rodActive ? "is-active" : ""}`}
            onClick={() => setRodActive((v) => !v)}
            aria-pressed={rodActive}
          >
            <span>{rodActive ? "Fishing Stick: ON" : "Fishing Stick"}</span>
            <span className="fishing-count mono">{caughtCount} caught</span>
          </button>
        </div>
      )}
    </>
  );
}
