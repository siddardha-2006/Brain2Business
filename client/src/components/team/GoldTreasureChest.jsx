import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const SPARKLE_OFFSETS = [
  { left: "28%", top: "30%", delay: 0 },
  { left: "50%", top: "24%", delay: 0.4 },
  { left: "68%", top: "34%", delay: 0.8 },
  { left: "42%", top: "40%", delay: 1.2 },
  { left: "60%", top: "26%", delay: 1.5 }
];

const REST_YAW = [-6, 0, 6];

/**
 * Floating photorealistic 3D Gold Treasure Box with zero card background.
 * Uses multi-layer CSS 3D perspective + cursor-reactive 3D tilt + GSAP levitation
 * and unlock burst transitioning from the locked 3D chest to the open treasure chest.
 */
export function GoldTreasureChest({
  index,
  isUnlocked,
  justUnlocked,
  disabled,
  onOpen
}) {
  const floatRef = useRef(null);
  const rigRef = useRef(null);
  const imgWrapRef = useRef(null);
  const auraRef = useRef(null);
  const burstRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  const baseYaw = REST_YAW[index % REST_YAW.length];

  // Continuous mid-air levitation
  useGSAP(
    () => {
      if (reducedMotion || !floatRef.current) return;
      gsap.to(floatRef.current, {
        y: index % 2 === 0 ? -13 : 13,
        duration: 2.5 + index * 0.4,
        ease: "sine.inOut",
        repeat: -1,
        yoyo: true
      });
    },
    { dependencies: [index, reducedMotion] }
  );

  // Subtle ambient sparkle float on open chests
  useGSAP(
    () => {
      if (!isUnlocked || reducedMotion || !rigRef.current) return;
      const sparkles = rigRef.current.querySelectorAll(".chest-glint");
      sparkles.forEach((el, sIdx) => {
        gsap.fromTo(
          el,
          { y: 6, opacity: 0.2, scale: 0.7 },
          {
            y: -14,
            opacity: 1,
            scale: 1.25,
            duration: 1.2 + (sIdx % 3) * 0.35,
            repeat: -1,
            yoyo: true,
            delay: sIdx * 0.25,
            ease: "sine.inOut"
          }
        );
      });
    },
    { dependencies: [isUnlocked, reducedMotion] }
  );

  // 3D depth tilt following cursor movement
  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (e) => {
      if (!rigRef.current) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      gsap.to(rigRef.current, {
        rotationY: baseYaw + nx * 16,
        rotationX: -ny * 12,
        duration: 0.5,
        ease: "power2.out",
        overwrite: "auto"
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [baseYaw, reducedMotion]);

  // Dramatic 3D unlock burst when chest unlocks after solving its question
  useGSAP(
    () => {
      if (!justUnlocked || reducedMotion) return;

      const tl = gsap.timeline();
      if (imgWrapRef.current) {
        tl.fromTo(
          imgWrapRef.current,
          { scale: 0.84, rotationZ: -4 },
          { scale: 1.08, rotationZ: 0, duration: 0.36, ease: "back.out(2)" }
        ).to(imgWrapRef.current, { scale: 1, duration: 0.26, ease: "power2.out" });
      }
      if (burstRef.current) {
        tl.fromTo(
          burstRef.current,
          { scale: 0.2, opacity: 0.95 },
          { scale: 1.65, opacity: 0, duration: 0.72, ease: "power2.out" },
          0
        );
      }
      if (auraRef.current) {
        tl.fromTo(
          auraRef.current,
          { scale: 0.5, opacity: 0.2 },
          { scale: 1.15, opacity: 1, duration: 0.6, ease: "power2.out" },
          0.08
        );
      }
    },
    { dependencies: [justUnlocked, reducedMotion] }
  );

  return (
    <button
      ref={floatRef}
      type="button"
      disabled={disabled}
      onClick={onOpen}
      className={`chest-float-btn ${isUnlocked ? "chest-float-btn--unlocked" : ""}`}
      aria-label={`Gold Treasure Box ${index + 1}${
        isUnlocked ? " (Unlocked)" : " (Locked — click to solve question)"
      }`}
    >
      <div className="chest-3d-stage">
        <div
          ref={rigRef}
          className="chest-3d-rig chest-3d-rig--render"
          style={{ transform: `rotateY(${baseYaw}deg)` }}
        >
          {/* Back volumetric golden rim aura */}
          <div
            ref={auraRef}
            className={`chest-render-aura ${isUnlocked ? "chest-render-aura--open" : ""}`}
            aria-hidden="true"
          />

          {justUnlocked && (
            <div ref={burstRef} className="chest-unlock-shockwave" aria-hidden="true" />
          )}

          {/* Photorealistic 3D chest asset layer */}
          <div ref={imgWrapRef} className="chest-render-wrap">
            <img
              src={isUnlocked ? "/assets/chest-unlocked.png" : "/assets/chest-locked.png"}
              alt={isUnlocked ? `Unlocked Gold Treasure Box ${index + 1}` : `Locked Gold Treasure Box ${index + 1}`}
              className="chest-render-img"
              draggable={false}
            />
          </div>

          {/* Foreground 3D golden glints hovering above open treasure */}
          {isUnlocked &&
            SPARKLE_OFFSETS.map((sp, sIdx) => (
              <span
                key={sIdx}
                className="chest-glint"
                style={{ left: sp.left, top: sp.top }}
                aria-hidden="true"
              />
            ))}
        </div>
      </div>

      <div className="chest-float-shadow" aria-hidden="true" />
      <span className="chest-float-tag mono">
        {isUnlocked ? `Box ${index + 1} · Open` : `Box ${index + 1} · Locked`}
      </span>
    </button>
  );
}
