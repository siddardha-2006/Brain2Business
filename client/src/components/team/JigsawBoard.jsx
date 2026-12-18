import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { JIGSAW_PIECES } from "./jigsawPaths.js";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

/**
 * Renders the sole 3x3 (9-piece) interlocking jigsaw puzzle board.
 * - phase="board": all 9 pieces assembled at exact initial coordinates and clickable.
 * - phase="blasting": targetIndex spins rapidly while all other 8 pieces blast away simultaneously.
 * - phase="question": stays blasted behind the focused question modal.
 * - phase="closing": question board collapses at center and transforms directly into the 9 pieces.
 */
export function JigsawBoard({
  questions = [],
  activeIndex = null,
  phase = "board",
  targetIndex = null,
  fromQuestion = false,
  onSelectPiece,
  onBlastComplete,
  onCloseComplete
}) {
  const boardRef = useRef(null);
  const tiltRef = useRef(null);
  const pieceRefs = useRef([]);
  const activeTlRef = useRef(null);
  const questionsRef = useRef(questions);
  const onBlastCompleteRef = useRef(onBlastComplete);
  const onCloseCompleteRef = useRef(onCloseComplete);
  questionsRef.current = questions;
  onBlastCompleteRef.current = onBlastComplete;
  onCloseCompleteRef.current = onCloseComplete;
  const reducedMotion = usePrefersReducedMotion();

  // Initial mount entrance
  useGSAP(
    () => {
      if (reducedMotion || !boardRef.current) return;
      gsap.fromTo(
        ".jigsaw-piece",
        { y: 10 },
        {
          y: 0,
          stagger: { amount: 0.25, from: "start" },
          duration: 0.35,
          ease: "power2.out",
          clearProps: "transform"
        }
      );
    },
    { scope: boardRef, dependencies: [reducedMotion] }
  );

  // Cursor-reactive 3D tilt on HTML wrapper (never on <svg> directly)
  useEffect(() => {
    if (reducedMotion || !tiltRef.current || phase !== "board") return;

    const tiltEl = tiltRef.current;
    const rotXTo = gsap.quickTo(tiltEl, "rotationX", { duration: 0.45, ease: "power3.out" });
    const rotYTo = gsap.quickTo(tiltEl, "rotationY", { duration: 0.45, ease: "power3.out" });
    const xTo = gsap.quickTo(tiltEl, "x", { duration: 0.5, ease: "power3.out" });
    const yTo = gsap.quickTo(tiltEl, "y", { duration: 0.5, ease: "power3.out" });

    let lastX = window.innerWidth / 2;
    let lastY = window.innerHeight / 2;
    let rafId = null;
    let latestEvent = null;

    const processPointer = () => {
      rafId = null;
      if (!latestEvent || !tiltRef.current) return;

      const { clientX, clientY } = latestEvent;
      const dx = Math.max(-35, Math.min(35, clientX - lastX));
      const dy = Math.max(-35, Math.min(35, clientY - lastY));
      lastX = clientX;
      lastY = clientY;

      const rect = tiltEl.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const normX = Math.max(-1.4, Math.min(1.4, (clientX - centerX) / Math.max(1, rect.width / 2)));
      const normY = Math.max(-1.4, Math.min(1.4, (clientY - centerY) / Math.max(1, rect.height / 2)));

      rotXTo(-normY * 9 - dy * 0.12);
      rotYTo(normX * 9 + dx * 0.12);
      xTo(normX * 10 + dx * 0.16);
      yTo(normY * 10 + dy * 0.16);
    };

    const onPointerMove = (e) => {
      latestEvent = e;
      if (!rafId) {
        rafId = window.requestAnimationFrame(processPointer);
      }
    };

    const onPointerLeave = () => {
      rotXTo(0);
      rotYTo(0);
      xTo(0);
      yTo(0);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [reducedMotion, phase]);

  // Blast-out on piece click / Prev / Next, and transform-from-question-board on close
  useEffect(() => {
    if (activeTlRef.current) {
      activeTlRef.current.kill();
      activeTlRef.current = null;
    }

    const tiltEl = tiltRef.current;
    const pieces = pieceRefs.current;
    if (!tiltEl) return;

    if (phase === "blasting" && targetIndex !== null) {
      if (reducedMotion) {
        onBlastCompleteRef.current?.(targetIndex);
        return;
      }

      gsap.to(tiltEl, {
        rotationX: 0,
        rotationY: 0,
        x: 0,
        y: 0,
        duration: 0.18,
        ease: "power2.out"
      });

      const targetMeta = JIGSAW_PIECES[targetIndex];
      const tl = gsap.timeline({
        onComplete: () => {
          activeTlRef.current = null;
          onBlastCompleteRef.current?.(targetIndex);
        }
      });
      activeTlRef.current = tl;

      // When switching via Prev/Next:
      // 1) Pieces fly back to their exact initial interlocked places
      // 2) The assembled puzzle revolves 360°
      // 3) Then the new target piece rapidly spins and blasts all other pieces away
      if (fromQuestion) {
        tl.to(pieces.filter(Boolean), {
          x: 0,
          y: 0,
          rotation: 0,
          scale: 1,
          opacity: (i) => (questionsRef.current[i] ? 1 : 0.55),
          duration: 0.36,
          ease: "back.out(1.25)",
          stagger: 0.012
        })
          .to(
            tiltEl,
            {
              rotation: 360,
              duration: 0.48,
              ease: "power2.inOut"
            },
            ">0.04"
          )
          .set(tiltEl, { rotation: 0 });
      }

      const blastStart = fromQuestion ? ">0.05" : 0;

      // 1) First: selected piece rotates rapidly in place
      const targetEl = pieces[targetIndex];
      if (targetEl && targetMeta) {
        tl.to(
          targetEl,
          {
            rotation: 900,
            scale: 1.28,
            svgOrigin: `${targetMeta.cx} ${targetMeta.cy}`,
            duration: 0.42,
            ease: "power2.in"
          },
          blastStart
        );
      }

      // 2) After rapid rotation: all other 8 pieces blast out at the exact same time
      tl.addLabel("blastOut");

      if (targetEl && targetMeta) {
        tl.to(
          targetEl,
          {
            x: (300 - targetMeta.cx) * 0.45,
            y: (300 - targetMeta.cy) * 0.45,
            scale: 1.5,
            opacity: 0,
            svgOrigin: `${targetMeta.cx} ${targetMeta.cy}`,
            duration: 0.3,
            ease: "power2.in"
          },
          "blastOut"
        );
      }

      JIGSAW_PIECES.forEach((meta, i) => {
        if (i === targetIndex) return;
        const el = pieces[i];
        if (!el) return;

        const vx = meta.cx - targetMeta.cx;
        const vy = meta.cy - targetMeta.cy;
        const dist = Math.max(1, Math.hypot(vx, vy));
        const nx = vx / dist;
        const ny = vy / dist;
        const blastDist = 560 + (i % 3) * 90;
        const spinDir = i % 2 === 0 ? 1 : -1;

        tl.to(
          el,
          {
            x: nx * blastDist,
            y: ny * blastDist,
            rotation: spinDir * (160 + (i % 4) * 55),
            scale: 0.5,
            opacity: 0,
            svgOrigin: `${meta.cx} ${meta.cy}`,
            duration: 0.44,
            ease: "power3.out"
          },
          "blastOut"
        );
      });
    } else if (phase === "closing") {
      // Question board collapses into center and transforms directly into the 9 puzzle pieces
      if (reducedMotion) {
        JIGSAW_PIECES.forEach((_, i) => {
          const el = pieces[i];
          if (el) {
            gsap.set(el, {
              clearProps: "transform",
              opacity: questionsRef.current[i] ? 1 : 0.55
            });
          }
        });
        onCloseCompleteRef.current?.();
        return;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          activeTlRef.current = null;
          JIGSAW_PIECES.forEach((_, i) => {
            const el = pieces[i];
            if (el) gsap.set(el, { clearProps: "transform" });
          });
          onCloseCompleteRef.current?.();
        }
      });
      activeTlRef.current = tl;

      // Spawn the 9 pieces clustered inside the collapsing question board at center
      JIGSAW_PIECES.forEach((meta, i) => {
        const el = pieces[i];
        if (!el) return;
        const spinDir = i % 2 === 0 ? -180 : 180;
        tl.set(
          el,
          {
            x: (300 - meta.cx) * 0.72,
            y: (300 - meta.cy) * 0.72,
            scale: 0.42,
            rotation: spinDir,
            opacity: 0,
            svgOrigin: `${meta.cx} ${meta.cy}`
          },
          0
        );
      });

      // Unfold from the collapsing question board into the full interlocked 3x3 grid
      JIGSAW_PIECES.forEach((meta, i) => {
        const el = pieces[i];
        if (!el) return;
        const targetOpacity = questionsRef.current[i] ? 1 : 0.55;

        tl.to(
          el,
          {
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0,
            opacity: targetOpacity,
            svgOrigin: `${meta.cx} ${meta.cy}`,
            duration: 0.54,
            ease: "back.out(1.35)"
          },
          0.16 + i * 0.018
        );
      });
    }
  }, [phase, targetIndex, fromQuestion, reducedMotion]);

  useEffect(() => {
    return () => {
      if (activeTlRef.current) {
        activeTlRef.current.kill();
        activeTlRef.current = null;
      }
    };
  }, []);

  return (
    <div ref={boardRef} className="jigsaw-stage">
      <div ref={tiltRef} className="jigsaw-tilt">
        <svg
          viewBox="-24 -24 648 648"
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid meet"
          className="jigsaw-svg"
          role="group"
          aria-label="9-piece puzzle board"
        >
          <defs>
            <filter id="jigsaw-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor="#ffffff" floodOpacity="0.82" />
            </filter>
            <linearGradient id="jigsaw-gloss-dark" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#262626" />
              <stop offset="45%" stopColor="#121212" />
              <stop offset="100%" stopColor="#070707" />
            </linearGradient>
            <linearGradient id="jigsaw-gloss-alt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1e1e1e" />
              <stop offset="50%" stopColor="#0b0b0b" />
              <stop offset="100%" stopColor="#040404" />
            </linearGradient>
            <linearGradient id="jigsaw-gloss-done" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="60%" stopColor="#e4e4e7" />
              <stop offset="100%" stopColor="#d4d4d8" />
            </linearGradient>
            <linearGradient id="jigsaw-emerald-open" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="55%" stopColor="#d1fae5" />
              <stop offset="100%" stopColor="#a7f3d0" />
            </linearGradient>
            <linearGradient id="jigsaw-emerald-alt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ecfdf5" />
              <stop offset="55%" stopColor="#a7f3d0" />
              <stop offset="100%" stopColor="#6ee7b7" />
            </linearGradient>
            <linearGradient id="jigsaw-emerald-done" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#34d399" />
              <stop offset="55%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>

          {JIGSAW_PIECES.map((piece) => {
            const question = questions[piece.index] || null;
            const isPlaceholder = !question;
            const isCompleted = Boolean(question?.isCompleted);
            const isActive =
              activeIndex === piece.index || (phase === "blasting" && targetIndex === piece.index);

            const stateClass = isPlaceholder
              ? "jigsaw-piece--empty"
              : isActive
                ? "jigsaw-piece--active"
                : isCompleted
                  ? "jigsaw-piece--done"
                  : "jigsaw-piece--open";

            const handleActivate = (e) => {
              e.stopPropagation();
              if (!isPlaceholder && phase === "board") {
                onSelectPiece?.(piece.index);
              }
            };

            const handleKeyDown = (e) => {
              if (isPlaceholder || phase !== "board") return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectPiece?.(piece.index);
              }
            };

            return (
              <g
                key={piece.index}
                ref={(el) => {
                  pieceRefs.current[piece.index] = el;
                }}
                className={`jigsaw-piece ${stateClass}`}
                role={isPlaceholder ? "presentation" : "button"}
                tabIndex={isPlaceholder ? -1 : 0}
                aria-label={
                  isPlaceholder
                    ? `Piece ${piece.index + 1}: Empty slot`
                    : `Puzzle piece ${piece.index + 1}${isCompleted ? " (Attempted)" : ""}`
                }
                onClick={handleActivate}
                onKeyDown={handleKeyDown}
                filter={isActive ? "url(#jigsaw-glow)" : undefined}
              >
                <path d={piece.path} className="jigsaw-piece__shape" />

                <text
                  x={piece.cx}
                  y={piece.cy - 28}
                  textAnchor="middle"
                  className="jigsaw-piece__num"
                >
                  {String(piece.index + 1).padStart(2, "0")}
                </text>

                <text
                  x={piece.cx}
                  y={piece.cy + 16}
                  textAnchor="middle"
                  className="jigsaw-piece__qmark"
                >
                  ?
                </text>

                <text
                  x={piece.cx}
                  y={piece.cy + 44}
                  textAnchor="middle"
                  className="jigsaw-piece__status"
                >
                  {isPlaceholder
                    ? "Unavailable"
                    : isCompleted
                      ? "✓ Attempted"
                      : "Click to answer"}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
