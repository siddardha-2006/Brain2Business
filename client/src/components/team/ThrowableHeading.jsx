import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const REAPPEAR_DELAY_MS = 30000;

/**
 * Monochrome stage heading (e.g. "Puzzle 1") that the user can grab and throw
 * with their cursor, then automatically reappears after 30 seconds.
 */
export function ThrowableHeading({ text = "Puzzle 1" }) {
  const headingRef = useRef(null);
  const timerRef = useRef(null);
  const dragRef = useRef({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    curX: 0,
    curY: 0,
    samples: []
  });

  const [isDragging, setIsDragging] = useState(false);
  const [isThrown, setIsThrown] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const clearReappearTimer = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    clearReappearTimer();
    setIsThrown(false);
    if (headingRef.current) {
      gsap.killTweensOf(headingRef.current);
      gsap.set(headingRef.current, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 });
    }
    return () => {
      clearReappearTimer();
      if (headingRef.current) {
        gsap.killTweensOf(headingRef.current);
      }
    };
  }, [text]);

  const scheduleReappear = () => {
    clearReappearTimer();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setIsThrown(false);
      if (!headingRef.current) return;

      gsap.killTweensOf(headingRef.current);
      if (reducedMotion) {
        gsap.set(headingRef.current, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 });
      } else {
        gsap.fromTo(
          headingRef.current,
          { x: 0, y: -24, rotation: 0, scale: 0.72, opacity: 0 },
          {
            x: 0,
            y: 0,
            rotation: 0,
            scale: 1,
            opacity: 1,
            duration: 0.6,
            ease: "back.out(1.7)"
          }
        );
      }
    }, REAPPEAR_DELAY_MS);
  };

  const handlePointerDown = (e) => {
    if (isThrown || e.button !== 0) return;
    const el = headingRef.current;
    if (!el) return;

    gsap.killTweensOf(el);
    el.setPointerCapture(e.pointerId);

    const now = performance.now();
    const curX = Number(gsap.getProperty(el, "x")) || 0;
    const curY = Number(gsap.getProperty(el, "y")) || 0;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX - curX,
      startY: e.clientY - curY,
      curX,
      curY,
      samples: [{ x: e.clientX, y: e.clientY, t: now }]
    };

    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId || !headingRef.current) return;

    const now = performance.now();
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    drag.curX = dx;
    drag.curY = dy;

    drag.samples.push({ x: e.clientX, y: e.clientY, t: now });
    // Keep only recent ~90ms of motion samples for accurate release velocity
    while (drag.samples.length > 2 && now - drag.samples[0].t > 90) {
      drag.samples.shift();
    }

    const prev = drag.samples[Math.max(0, drag.samples.length - 2)];
    const dt = Math.max(8, now - prev.t);
    const vx = ((e.clientX - prev.x) / dt) * 16;
    const tilt = Math.max(-22, Math.min(22, vx * 0.65));

    gsap.set(headingRef.current, {
      x: dx,
      y: dy,
      rotation: reducedMotion ? 0 : tilt,
      scale: 1.04
    });
  };

  const handlePointerEnd = (e) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    drag.active = false;
    setIsDragging(false);

    const el = headingRef.current;
    if (!el) return;

    try {
      if (el.hasPointerCapture(e.pointerId)) {
        el.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore if pointer capture already released
    }

    const now = performance.now();
    const first = drag.samples[0] || { x: e.clientX, y: e.clientY, t: now };
    const dtSec = Math.max(0.016, (now - first.t) / 1000);
    const vx = (e.clientX - first.x) / dtSec;
    const vy = (e.clientY - first.y) / dtSec;
    const speed = Math.hypot(vx, vy);
    const displacement = Math.hypot(drag.curX, drag.curY);

    // Throw if user flicked with velocity OR dragged substantially away
    if (speed > 220 || displacement > 110) {
      setIsThrown(true);

      const dirX = speed > 50 ? vx / speed : drag.curX / Math.max(1, displacement);
      const dirY = speed > 50 ? vy / speed : drag.curY / Math.max(1, displacement);
      const travel = Math.max(window.innerWidth, window.innerHeight) * 0.95;

      const targetX = drag.curX + dirX * travel + vx * 0.25;
      const targetY = drag.curY + dirY * travel + vy * 0.25 + 140;
      const spin = Math.max(-720, Math.min(720, vx * 0.35 + (dirX >= 0 ? 180 : -180)));

      if (reducedMotion) {
        gsap.set(el, { opacity: 0 });
      } else {
        gsap.to(el, {
          x: targetX,
          y: targetY,
          rotation: spin,
          scale: 0.78,
          opacity: 0,
          duration: 0.72,
          ease: "power2.out"
        });
      }

      scheduleReappear();
    } else {
      // Gentle elastic snap back when only nudged/clicked
      gsap.to(el, {
        x: 0,
        y: 0,
        rotation: 0,
        scale: 1,
        duration: 0.55,
        ease: "elastic.out(1, 0.45)"
      });
    }
  };

  return (
    <div className="throwable-heading-slot">
      <h1
        ref={headingRef}
        className={`throwable-heading ${isDragging ? "is-dragging" : ""} ${isThrown ? "is-thrown" : ""}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        title="Drag and throw with your cursor (reappears in 30s)"
      >
        {text}
      </h1>
    </div>
  );
}
