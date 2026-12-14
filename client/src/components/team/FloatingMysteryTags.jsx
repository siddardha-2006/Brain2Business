import { useEffect, useRef } from "react";
import gsap from "gsap";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const TAG_SIZE = 54;
const EDGE_MARGIN = 26;
const TOP_NAV_MARGIN = 92;

// Initial perimeter anchors (normalized 0..1 around the central Rubik's Cube)
const INITIAL_ANCHORS = [
  { rx: 0.14, ry: 0.22 },
  { rx: 0.28, ry: 0.15 },
  { rx: 0.72, ry: 0.16 },
  { rx: 0.86, ry: 0.25 },
  { rx: 0.12, ry: 0.56 },
  { rx: 0.88, ry: 0.54 },
  { rx: 0.18, ry: 0.82 },
  { rx: 0.50, ry: 0.86 },
  { rx: 0.82, ry: 0.81 }
];

/**
 * 9 buoyant "?" mystery tag buttons that float around the water screen,
 * stay strictly clamped within viewport bounds, gently react to cursor wakes,
 * and sink into the water with a splash when solved.
 */
export function FloatingMysteryTags({
  questions = [],
  phase = "board",
  onSelect
}) {
  const btnRefs = useRef([]);
  const ringRefs = useRef([]);
  const solvedStateRef = useRef(Array(9).fill(false));
  const sinkingDoneRef = useRef(Array(9).fill(false));
  const bodiesRef = useRef([]);
  const reducedMotion = usePrefersReducedMotion();

  // Initialize buoyant physics bodies & run viewport-clamped drift loop
  useEffect(() => {
    const winW = window.innerWidth || 1280;
    const winH = window.innerHeight || 720;

    if (bodiesRef.current.length === 0) {
      bodiesRef.current = INITIAL_ANCHORS.map((a, idx) => {
        const minX = EDGE_MARGIN;
        const maxX = Math.max(minX, winW - TAG_SIZE - EDGE_MARGIN);
        const minY = TOP_NAV_MARGIN;
        const maxY = Math.max(minY, winH - TAG_SIZE - EDGE_MARGIN);
        const angle = (idx * 2.1) % (Math.PI * 2);
        const speed = 26 + (idx % 4) * 7;

        return {
          x: Math.min(maxX, Math.max(minX, winW * a.rx - TAG_SIZE / 2)),
          y: Math.min(maxY, Math.max(minY, winH * a.ry - TAG_SIZE / 2)),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          bobPhase: idx * 0.9,
          sinkOffset: 0,
          sinking: false
        };
      });
    }

    const applyPosition = (idx, body, time = 0) => {
      const el = btnRefs.current[idx];
      if (!el || body.sinking) return;
      const isSolved = solvedStateRef.current[idx];
      if (isSolved && sinkingDoneRef.current[idx]) return;

      const bobRot = reducedMotion ? 0 : Math.sin(time * 1.4 + body.bobPhase) * 8;
      const bobY = reducedMotion ? 0 : Math.cos(time * 1.8 + body.bobPhase) * 3.5;

      el.style.transform = `translate3d(${body.x.toFixed(1)}px, ${(body.y + bobY).toFixed(
        1
      )}px, 0) rotate(${bobRot.toFixed(1)}deg)`;
    };

    if (reducedMotion) {
      bodiesRef.current.forEach((b, idx) => applyPosition(idx, b, 0));
      return;
    }

    let pointerX = -9999;
    let pointerY = -9999;
    let pointerVx = 0;
    let pointerVy = 0;
    let lastPtrX = null;
    let lastPtrY = null;

    const onPointerMove = (e) => {
      if (lastPtrX !== null && lastPtrY !== null) {
        pointerVx = Math.max(-24, Math.min(24, e.clientX - lastPtrX));
        pointerVy = Math.max(-24, Math.min(24, e.clientY - lastPtrY));
      }
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    const onResize = () => {
      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      const minX = EDGE_MARGIN;
      const maxX = Math.max(minX, w - TAG_SIZE - EDGE_MARGIN);
      const minY = TOP_NAV_MARGIN;
      const maxY = Math.max(minY, h - TAG_SIZE - EDGE_MARGIN);

      bodiesRef.current.forEach((b) => {
        b.x = Math.min(maxX, Math.max(minX, b.x));
        b.y = Math.min(maxY, Math.max(minY, b.y));
      });
    };

    let lastTime = performance.now();
    const tick = (gsapTime) => {
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      pointerVx *= 0.9;
      pointerVy *= 0.9;

      const w = window.innerWidth || 1280;
      const h = window.innerHeight || 720;
      const minX = EDGE_MARGIN;
      const maxX = Math.max(minX, w - TAG_SIZE - EDGE_MARGIN);
      const minY = TOP_NAV_MARGIN;
      const maxY = Math.max(minY, h - TAG_SIZE - EDGE_MARGIN);

      const centerX = w / 2;
      const centerY = h / 2;
      const cubeKeepoutRadius = Math.min(w, h) * 0.24;

      const bodies = bodiesRef.current;

      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        if (b.sinking || (solvedStateRef.current[i] && sinkingDoneRef.current[i])) continue;

        const cx = b.x + TAG_SIZE / 2;
        const cy = b.y + TAG_SIZE / 2;

        // Gentle water current drift
        b.vx += Math.sin(gsapTime * 0.6 + i) * 6 * dt;
        b.vy += Math.cos(gsapTime * 0.55 + i * 1.3) * 6 * dt;

        // Cursor wake pushes nearby floating tags smoothly through the water
        const pdx = cx - pointerX;
        const pdy = cy - pointerY;
        const pDist = Math.hypot(pdx, pdy);
        if (pDist < 130 && pDist > 1) {
          const push = (1 - pDist / 130) * 140 * dt;
          b.vx += (pdx / pDist) * push + pointerVx * 1.2 * dt * 10;
          b.vy += (pdy / pDist) * push + pointerVy * 1.2 * dt * 10;
        }

        // Keep tags floating around the Rubik's Cube instead of sitting behind it
        const cdx = cx - centerX;
        const cdy = cy - centerY;
        const cDist = Math.hypot(cdx, cdy);
        if (cDist < cubeKeepoutRadius && cDist > 1) {
          const repel = (1 - cDist / cubeKeepoutRadius) * 260 * dt;
          b.vx += (cdx / cDist) * repel;
          b.vy += (cdy / cDist) * repel;
        }

        // Soft tag-to-tag separation so buttons stay easy to click
        for (let j = i + 1; j < bodies.length; j += 1) {
          const o = bodies[j];
          if (o.sinking || (solvedStateRef.current[j] && sinkingDoneRef.current[j])) continue;
          const ox = cx - (o.x + TAG_SIZE / 2);
          const oy = cy - (o.y + TAG_SIZE / 2);
          const dist = Math.hypot(ox, oy);
          const minDist = TAG_SIZE + 18;
          if (dist < minDist && dist > 0.5) {
            const sep = ((minDist - dist) / minDist) * 160 * dt;
            const nx = ox / dist;
            const ny = oy / dist;
            b.vx += nx * sep;
            b.vy += ny * sep;
            o.vx -= nx * sep;
            o.vy -= ny * sep;
          }
        }

        // Clamp speed to calm floating pace
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 52) {
          b.vx = (b.vx / spd) * 52;
          b.vy = (b.vy / spd) * 52;
        } else if (spd < 18) {
          b.vx *= 1.03;
          b.vy *= 1.03;
        }

        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Hard screen-boundary containment + elastic bounce (never leaves screen)
        if (b.x <= minX) {
          b.x = minX;
          b.vx = Math.abs(b.vx);
        } else if (b.x >= maxX) {
          b.x = maxX;
          b.vx = -Math.abs(b.vx);
        }

        if (b.y <= minY) {
          b.y = minY;
          b.vy = Math.abs(b.vy);
        } else if (b.y >= maxY) {
          b.y = maxY;
          b.vy = -Math.abs(b.vy);
        }

        applyPosition(i, b, gsapTime);
      }
    };

    gsap.ticker.add(tick);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
    };
  }, [reducedMotion]);

  // Sink newly solved question tags into the water when back on board
  useEffect(() => {
    questions.slice(0, 9).forEach((q, idx) => {
      const isSolved = Boolean(q?.isCompleted);
      const wasSolved = solvedStateRef.current[idx];
      const el = btnRefs.current[idx];
      const body = bodiesRef.current[idx];
      if (!el || !body) return;

      if (isSolved && !wasSolved) {
        if (phase !== "board") {
          // Wait until modal closes back to the water board so the user sees it sink
          return;
        }

        solvedStateRef.current[idx] = true;
        body.sinking = true;

        const cx = body.x + TAG_SIZE / 2;
        const cy = body.y + TAG_SIZE / 2;

        // Trigger real water splash on the background water simulation
        window.dispatchEvent(
          new CustomEvent("b2b-water-disturb", {
            detail: { clientX: cx, clientY: cy, radius: 6.5, strength: 115 }
          })
        );

        const ring = ringRefs.current[idx];
        if (ring && !reducedMotion) {
          gsap.fromTo(
            ring,
            { x: cx, y: cy, scale: 0.25, opacity: 0.85 },
            { scale: 2.3, opacity: 0, duration: 0.95, ease: "power2.out" }
          );
        }

        if (reducedMotion) {
          body.sinking = false;
          sinkingDoneRef.current[idx] = true;
          gsap.set(el, {
            x: body.x,
            y: body.y + 18,
            scale: 0.56,
            opacity: 0.18
          });
          return;
        }

        // Submerge smoothly down into the water
        const sinkY = Math.min(
          (window.innerHeight || 720) - TAG_SIZE - EDGE_MARGIN,
          body.y + 38
        );
        gsap.fromTo(
          el,
          { x: body.x, y: body.y, scale: 1, opacity: 1 },
          {
            x: body.x,
            y: sinkY,
            scale: 0.54,
            rotation: idx % 2 === 0 ? 22 : -22,
            opacity: 0.18,
            filter: "blur(1.8px)",
            duration: 1.05,
            ease: "power2.in",
            onComplete: () => {
              body.sinking = false;
              sinkingDoneRef.current[idx] = true;
            }
          }
        );
      } else if (isSolved && wasSolved && !sinkingDoneRef.current[idx] && !body.sinking) {
        sinkingDoneRef.current[idx] = true;
        gsap.set(el, {
          x: body.x,
          y: body.y,
          scale: 0.54,
          opacity: 0.18,
          filter: "blur(1.8px)"
        });
      }
    });
  }, [questions, phase, reducedMotion]);

  return (
    <div className="floating-tags-layer" role="group" aria-label="Floating puzzle question tags">
      {Array.from({ length: 9 }).map((_, idx) => {
        const q = questions[idx];
        const isSolved = Boolean(q?.isCompleted);
        const disabled = !q || phase !== "board" || isSolved;

        return (
          <div key={idx}>
            <span
              ref={(el) => {
                ringRefs.current[idx] = el;
              }}
              className="mystery-sink-ring"
              aria-hidden="true"
            />
            <button
              ref={(el) => {
                btnRefs.current[idx] = el;
              }}
              type="button"
              disabled={disabled}
              className={`mystery-tag ${isSolved ? "mystery-tag--sunk" : ""} ${
                !q ? "mystery-tag--empty" : ""
              }`}
              aria-label={
                q
                  ? isSolved
                    ? `Solved puzzle ${idx + 1} submerged in water`
                    : `Open floating puzzle ${idx + 1}`
                  : `Unavailable slot ${idx + 1}`
              }
              onClick={() => onSelect?.(idx)}
            >
              <span className="mystery-tag__mark">{idx + 1}</span>
              {isSolved && <span className="mystery-tag__check">✓</span>}
            </button>
          </div>
        );
      })}
    </div>
  );
}
