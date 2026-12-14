import { useEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import {
  SOLVE_MOVES,
  applyMoveToCubies,
  buildCubeStateAtSolvedSteps,
  mulMat4,
  rotationMat4,
  toCssMatrix3d,
  translationMat4
} from "./rubikMath.js";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const CUBIE_SIZE = 54;
const CUBIE_STEP = 56; // 2px gap avoids coplanar CSS z-fighting while core seals seams
const HALF_CUBIE = CUBIE_SIZE / 2;
const CORE_HALF = 54;

const FACE_DEFS = [
  { key: "front", axis: "z", dir: 1, transform: `translateZ(${HALF_CUBIE}px)` },
  { key: "back", axis: "z", dir: -1, transform: `rotateY(180deg) translateZ(${HALF_CUBIE}px)` },
  { key: "right", axis: "x", dir: 1, transform: `rotateY(90deg) translateZ(${HALF_CUBIE}px)` },
  { key: "left", axis: "x", dir: -1, transform: `rotateY(-90deg) translateZ(${HALF_CUBIE}px)` },
  { key: "top", axis: "y", dir: -1, transform: `rotateX(90deg) translateZ(${HALF_CUBIE}px)` },
  { key: "bottom", axis: "y", dir: 1, transform: `rotateX(-90deg) translateZ(${HALF_CUBIE}px)` }
];

/**
 * True solid 27-cubie 3D 6-color Rubik's Cube for Stage 2 (Medium).
 * - Starts scrambled by 9 real 90° moves (1 per question).
 * - Automatically performs one inverse 90° slice turn on each solved answer (0..9).
 * - Blasts into 27 solid 3D cubies when a "?" button or Prev/Next is clicked.
 */
export function RubiksCube({
  solvedSteps = 0,
  phase = "board", // "board" | "blasting" | "question" | "closing"
  fromQuestion = false,
  onBlastComplete,
  onCloseComplete
}) {
  const stageRef = useRef(null);
  const rigRef = useRef(null);
  const coreRef = useRef(null);
  const cubieRefs = useRef([]);
  const cubieStateRef = useRef(buildCubeStateAtSolvedSteps(0));
  const appliedStepsRef = useRef(0);
  const activeTlRef = useRef(null);
  const onBlastCompleteRef = useRef(onBlastComplete);
  const onCloseCompleteRef = useRef(onCloseComplete);
  onBlastCompleteRef.current = onBlastComplete;
  onCloseCompleteRef.current = onCloseComplete;

  const reducedMotion = usePrefersReducedMotion();
  const initialCubies = useMemo(() => buildCubeStateAtSolvedSteps(0), []);

  const applyInstantMatrices = (state) => {
    state.forEach((c, idx) => {
      const el = cubieRefs.current[idx];
      if (!el) return;
      const base = mulMat4(
        translationMat4(c.pos.x * CUBIE_STEP, c.pos.y * CUBIE_STEP, c.pos.z * CUBIE_STEP),
        c.rot
      );
      el.style.transform = toCssMatrix3d(base);
      el.style.opacity = "";
    });
    if (coreRef.current) {
      coreRef.current.style.opacity = "";
      coreRef.current.style.transform = "";
    }
  };

  // Mount: set clean 3D angle & initial 9-move scrambled cubies
  useEffect(() => {
    if (rigRef.current) {
      gsap.set(rigRef.current, { rotationX: -26, rotationY: -38, rotationZ: 0 });
    }
    const startState = buildCubeStateAtSolvedSteps(solvedSteps);
    cubieStateRef.current = startState;
    appliedStepsRef.current = Math.min(9, solvedSteps);
    applyInstantMatrices(startState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Gentle ambient float in water + cursor-reactive 3D orbit around base angle
  useEffect(() => {
    if (reducedMotion || !rigRef.current || !stageRef.current || phase !== "board") return;

    const rig = rigRef.current;
    const floatTween = gsap.to(stageRef.current, {
      y: -10,
      duration: 2.6,
      ease: "sine.inOut",
      repeat: -1,
      yoyo: true
    });

    const rotXTo = gsap.quickTo(rig, "rotationX", { duration: 0.45, ease: "power3.out" });
    const rotYTo = gsap.quickTo(rig, "rotationY", { duration: 0.45, ease: "power3.out" });

    const onPointerMove = (e) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      rotXTo(-26 - ny * 26);
      rotYTo(-38 + nx * 36);
    };

    const onPointerLeave = () => {
      rotXTo(-26);
      rotYTo(-38);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    return () => {
      floatTween.kill();
      if (stageRef.current) gsap.set(stageRef.current, { y: 0 });
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [reducedMotion, phase]);

  // Automatic step-by-step solve animation whenever solvedSteps advances (when back on board)
  useEffect(() => {
    if (phase !== "board") return;

    const targetSteps = Math.max(0, Math.min(9, solvedSteps));
    if (targetSteps === appliedStepsRef.current) return;

    if (targetSteps < appliedStepsRef.current) {
      const resetState = buildCubeStateAtSolvedSteps(targetSteps);
      cubieStateRef.current = resetState;
      appliedStepsRef.current = targetSteps;
      applyInstantMatrices(resetState);
      return;
    }

    if (reducedMotion) {
      const nextState = buildCubeStateAtSolvedSteps(targetSteps);
      cubieStateRef.current = nextState;
      appliedStepsRef.current = targetSteps;
      applyInstantMatrices(nextState);
      return;
    }

    const movesToRun = [];
    for (let s = appliedStepsRef.current; s < targetSteps; s += 1) {
      movesToRun.push(SOLVE_MOVES[s]);
    }
    appliedStepsRef.current = targetSteps;

    const tl = gsap.timeline();
    movesToRun.forEach((move) => {
      const proxy = { deg: 0 };
      let snapshot = null;

      tl.to(proxy, {
        deg: move.angle,
        duration: 0.56,
        ease: "power2.inOut",
        onStart: () => {
          snapshot = cubieStateRef.current;
        },
        onUpdate: () => {
          if (!snapshot) return;
          const stepRot = rotationMat4(move.axis, proxy.deg);
          snapshot.forEach((c, idx) => {
            if (c.pos[move.axis] !== move.layer) return;
            const el = cubieRefs.current[idx];
            if (!el) return;
            const base = mulMat4(
              translationMat4(c.pos.x * CUBIE_STEP, c.pos.y * CUBIE_STEP, c.pos.z * CUBIE_STEP),
              c.rot
            );
            el.style.transform = toCssMatrix3d(mulMat4(stepRot, base));
          });
        },
        onComplete: () => {
          const updated = applyMoveToCubies(cubieStateRef.current, move);
          cubieStateRef.current = updated;
          applyInstantMatrices(updated);
        }
      });
    });

    return () => {
      tl.kill();
    };
  }, [solvedSteps, phase, reducedMotion]);

  // Blast-into-27-pieces on "?" click or Prev/Next, and morph-reassembly on modal close
  useEffect(() => {
    if (activeTlRef.current) {
      activeTlRef.current.kill();
      activeTlRef.current = null;
    }

    const rig = rigRef.current;
    if (!rig) return;

    if (phase === "blasting") {
      if (reducedMotion) {
        onBlastCompleteRef.current?.();
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          activeTlRef.current = null;
          onBlastCompleteRef.current?.();
        }
      });
      activeTlRef.current = tl;

      const state = cubieStateRef.current;

      if (fromQuestion) {
        const regatherProxy = { t: 0 };
        tl.to(regatherProxy, {
          t: 1,
          duration: 0.34,
          ease: "back.out(1.25)",
          onUpdate: () => {
            const k = 1 - regatherProxy.t;
            state.forEach((c, idx) => {
              const el = cubieRefs.current[idx];
              if (!el) return;
              const dist = 360 * k;
              const bx = c.pos.x * CUBIE_STEP + c.pos.x * dist;
              const by = c.pos.y * CUBIE_STEP + c.pos.y * dist;
              const bz = c.pos.z * CUBIE_STEP + c.pos.z * dist;
              const spin = rotationMat4(idx % 2 === 0 ? "y" : "x", 220 * k);
              const m = mulMat4(translationMat4(bx, by, bz), mulMat4(spin, c.rot));
              el.style.transform = toCssMatrix3d(m);
              el.style.opacity = String(Math.min(1, regatherProxy.t * 1.2));
            });
            if (coreRef.current) {
              coreRef.current.style.opacity = String(Math.min(1, regatherProxy.t));
            }
          },
          onComplete: () => applyInstantMatrices(cubieStateRef.current)
        }).to(
          rig,
          {
            rotationY: "+=360",
            duration: 0.46,
            ease: "power2.inOut"
          },
          ">0.04"
        );
      }

      tl.to(rig, {
        rotationY: "+=540",
        rotationX: "+=180",
        duration: 0.4,
        ease: "power2.in"
      });

      const blastProxy = { p: 0 };
      tl.to(blastProxy, {
        p: 1,
        duration: 0.46,
        ease: "power3.out",
        onStart: () => {
          if (coreRef.current) coreRef.current.style.opacity = "0";
        },
        onUpdate: () => {
          const p = blastProxy.p;
          state.forEach((c, idx) => {
            const el = cubieRefs.current[idx];
            if (!el) return;
            const dx = c.pos.x || (idx % 2 === 0 ? 0.45 : -0.45);
            const dy = c.pos.y || (idx % 3 === 0 ? -0.45 : 0.45);
            const dz = c.pos.z || 0.6;
            const len = Math.max(0.5, Math.hypot(dx, dy, dz));
            const spread = (420 + (idx % 5) * 65) * p;
            const px = c.pos.x * CUBIE_STEP + (dx / len) * spread;
            const py = c.pos.y * CUBIE_STEP + (dy / len) * spread;
            const pz = c.pos.z * CUBIE_STEP + (dz / len) * spread;

            const spin = mulMat4(
              rotationMat4("x", (idx % 2 === 0 ? 1 : -1) * 260 * p),
              rotationMat4("y", (idx % 3 === 0 ? -1 : 1) * 320 * p)
            );
            const m = mulMat4(translationMat4(px, py, pz), mulMat4(spin, c.rot));
            el.style.transform = toCssMatrix3d(m);
            el.style.opacity = String(Math.max(0, 1 - p * 1.15));
          });
        }
      });
    } else if (phase === "closing") {
      if (reducedMotion) {
        gsap.set(rig, { rotationX: -26, rotationY: -38, rotationZ: 0 });
        applyInstantMatrices(cubieStateRef.current);
        onCloseCompleteRef.current?.();
        return;
      }

      const state = cubieStateRef.current;
      const reassembleProxy = { p: 1 };
      const tl = gsap.timeline({
        onComplete: () => {
          activeTlRef.current = null;
          gsap.set(rig, { rotationX: -26, rotationY: -38, rotationZ: 0 });
          applyInstantMatrices(cubieStateRef.current);
          onCloseCompleteRef.current?.();
        }
      });
      activeTlRef.current = tl;

      tl.to(
        reassembleProxy,
        {
          p: 0,
          duration: 0.54,
          ease: "back.out(1.25)",
          onUpdate: () => {
            const p = reassembleProxy.p;
            state.forEach((c, idx) => {
              const el = cubieRefs.current[idx];
              if (!el) return;
              const spread = 240 * p;
              const px = c.pos.x * CUBIE_STEP + c.pos.x * spread;
              const py = c.pos.y * CUBIE_STEP + c.pos.y * spread;
              const pz = c.pos.z * CUBIE_STEP + c.pos.z * spread;
              const spin = rotationMat4(idx % 2 === 0 ? "y" : "x", 200 * p);
              const m = mulMat4(translationMat4(px, py, pz), mulMat4(spin, c.rot));
              el.style.transform = toCssMatrix3d(m);
              el.style.opacity = String(Math.min(1, (1 - p) * 1.25));
            });
            if (coreRef.current) {
              coreRef.current.style.opacity = p < 0.25 ? "1" : "0";
            }
          }
        },
        0.14
      );
    }
  }, [phase, fromQuestion, reducedMotion]);

  useEffect(() => {
    return () => {
      if (activeTlRef.current) {
        activeTlRef.current.kill();
        activeTlRef.current = null;
      }
    };
  }, []);

  return (
    <div ref={stageRef} className="rubik-stage" aria-label="3D Rubik's Cube">
      <div ref={rigRef} className="rubik-rig">
        {/* Solid black internal core seals any seams between cubies from every angle */}
        <div ref={coreRef} className="rubik-core" aria-hidden="true">
          <span className="rubik-core__face" style={{ transform: `translateZ(${CORE_HALF}px)` }} />
          <span className="rubik-core__face" style={{ transform: `rotateY(180deg) translateZ(${CORE_HALF}px)` }} />
          <span className="rubik-core__face" style={{ transform: `rotateY(90deg) translateZ(${CORE_HALF}px)` }} />
          <span className="rubik-core__face" style={{ transform: `rotateY(-90deg) translateZ(${CORE_HALF}px)` }} />
          <span className="rubik-core__face" style={{ transform: `rotateX(90deg) translateZ(${CORE_HALF}px)` }} />
          <span className="rubik-core__face" style={{ transform: `rotateX(-90deg) translateZ(${CORE_HALF}px)` }} />
        </div>

        {initialCubies.map((c, idx) => (
          <div
            key={c.id}
            ref={(el) => {
              cubieRefs.current[idx] = el;
            }}
            className="rubik-cubie"
          >
            {FACE_DEFS.map((face) => {
              const isOuter = c.initPos[face.axis] === face.dir;
              return (
                <div
                  key={face.key}
                  className="rubik-plastic-face"
                  style={{ transform: face.transform }}
                >
                  {isOuter && <span className={`rubik-sticker rubik-sticker--${face.key}`} />}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
