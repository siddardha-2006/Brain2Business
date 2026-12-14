import { useEffect, useId, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { buildChessStateAtStep, CHESS_TURNS } from "./chessEngine.js";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"];

export function ChessPieceGlyph({ type, color, size = 34 }) {
  const uid = useId();
  const isWhite = color === "w";
  const wId = `wPieceGrad-${uid}`;
  const bId = `bPieceGrad-${uid}`;
  const fill = isWhite ? `url(#${wId})` : `url(#${bId})`;
  const stroke = isWhite ? "#1c1216" : "#fb7185";
  const strokeWidth = isWhite ? "1.65" : "1.55";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 45 45"
      className={`chess-piece-svg chess-piece-svg--${isWhite ? "white" : "black"}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={wId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e2e8f0" />
          <stop offset="100%" stopColor="#94a3b8" />
        </linearGradient>
        <linearGradient id={bId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#3b1924" />
          <stop offset="52%" stopColor="#170a0f" />
          <stop offset="100%" stopColor="#070204" />
        </linearGradient>
      </defs>

      {type === "K" && (
        <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round">
          <path d="M22.5 11.63V6M20 8h5" strokeLinecap="round" />
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
          <path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" fill="none" />
        </g>
      )}

      {type === "Q" && (
        <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round">
          <circle cx="6" cy="12" r="2.2" />
          <circle cx="14" cy="9" r="2.2" />
          <circle cx="22.5" cy="8" r="2.2" />
          <circle cx="31" cy="9" r="2.2" />
          <circle cx="39" cy="12" r="2.2" />
          <path d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-13.5V25L7 14l2 12z" />
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
        </g>
      )}

      {type === "R" && (
        <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round">
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
          <path d="M34 14l-3 3H14l-3-3" />
          <path d="M31 17v12.5H14V17" />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          <path d="M11 14h23" fill="none" />
        </g>
      )}

      {type === "B" && (
        <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round">
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
          <circle cx="22.5" cy="8" r="2.5" />
          <path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" fill="none" strokeLinecap="round" />
        </g>
      )}

      {type === "N" && (
        <g fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round">
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
          <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
          <circle cx="15" cy="15.5" r="1.2" fill={stroke} stroke="none" />
        </g>
      )}

      {type === "P" && (
        <path
          d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

/**
 * Interactive 8x8 Obsidian-Crimson Grandmaster Chessboard for Stage 3 (Hard).
 * Executes choreographed moves on every solved answer, ending in 9. Qg7# Checkmate.
 */
export function ChessBoardPuzzle({
  solvedSteps,
  phase,
  fromQuestion,
  replayTick = 0,
  onSelectActivePiece,
  onOpenTransitionComplete,
  onCloseTransitionComplete,
  onCheckmateComplete
}) {
  const frameRef = useRef(null);
  const kingCheckmateRef = useRef(null);
  const [displayedStep, setDisplayedStep] = useState(() => Math.min(9, solvedSteps));
  const [showBlackReply, setShowBlackReply] = useState(true);
  const [checkmateAlert, setCheckmateAlert] = useState(solvedSteps >= 9);
  const [advanceSeq, setAdvanceSeq] = useState(0);
  const timersRef = useRef([]);
  const isAdvancingRef = useRef(false);
  const reducedMotion = usePrefersReducedMotion();

  const clearTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  // Optional replay trigger from stage view
  useEffect(() => {
    if (replayTick <= 0) return;
    clearTimers();
    isAdvancingRef.current = false;
    setCheckmateAlert(false);
    setDisplayedStep(0);
    setShowBlackReply(true);
  }, [replayTick]);

  const boardState = useMemo(
    () => buildChessStateAtStep(displayedStep, showBlackReply),
    [displayedStep, showBlackReply]
  );

  // Subtle 3D tilt following cursor when resting on board
  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (e) => {
      if (!frameRef.current || phase !== "board") return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      gsap.to(frameRef.current, {
        rotationY: nx * 5.5,
        rotationX: 6 - ny * 4.5,
        duration: 0.45,
        ease: "power2.out",
        overwrite: "auto"
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [phase, reducedMotion]);

  // Sequential White -> Black animated turn execution whenever solvedSteps > displayedStep
  useEffect(() => {
    if (phase !== "board") return;
    if (solvedSteps <= displayedStep) {
      if (solvedSteps < displayedStep) {
        clearTimers();
        isAdvancingRef.current = false;
        setDisplayedStep(solvedSteps);
        setShowBlackReply(true);
        setCheckmateAlert(solvedSteps >= CHESS_TURNS.length);
      }
      return;
    }

    if (reducedMotion) {
      setDisplayedStep(solvedSteps);
      setShowBlackReply(true);
      const isMate = solvedSteps >= CHESS_TURNS.length;
      setCheckmateAlert(isMate);
      if (isMate) onCheckmateComplete?.();
      return;
    }

    if (isAdvancingRef.current) return;
    isAdvancingRef.current = true;

    const nextStep = displayedStep + 1;
    const turn = CHESS_TURNS[nextStep - 1];
    if (!turn) {
      isAdvancingRef.current = false;
      return;
    }

    // 1. Play White's strike first
    setShowBlackReply(false);
    setDisplayedStep(nextStep);

    if (turn.blackReply) {
      const tReply = setTimeout(() => {
        setShowBlackReply(true);
      }, 520);

      const tDone = setTimeout(() => {
        isAdvancingRef.current = false;
        setAdvanceSeq((n) => n + 1);
      }, 1020);
      timersRef.current.push(tReply, tDone);
    } else {
      // Turn 9: Checkmate!
      const tMate = setTimeout(() => {
        setCheckmateAlert(true);
        if (frameRef.current) {
          gsap.fromTo(
            frameRef.current,
            { x: -6 },
            { x: 6, duration: 0.055, repeat: 5, yoyo: true, clearProps: "x" }
          );
        }
      }, 480);

      const tPortal = setTimeout(() => {
        isAdvancingRef.current = false;
        onCheckmateComplete?.();
      }, 1750);
      timersRef.current.push(tMate, tPortal);
    }
  }, [solvedSteps, displayedStep, phase, advanceSeq, reducedMotion, onCheckmateComplete]);

  // Topple Black King smoothly when Checkmate triggers
  useGSAP(
    () => {
      if (!checkmateAlert || !kingCheckmateRef.current || reducedMotion) return;
      gsap.to(kingCheckmateRef.current, {
        rotation: 68,
        y: 5,
        opacity: 0.78,
        duration: 0.65,
        ease: "bounce.out"
      });
    },
    { dependencies: [checkmateAlert, reducedMotion] }
  );

  // Board surge / focus transition when opening or closing a question modal
  useGSAP(
    () => {
      if (!frameRef.current) return;

      if (phase === "opening") {
        if (reducedMotion) {
          onOpenTransitionComplete?.();
          return;
        }
        if (fromQuestion) {
          gsap.fromTo(
            frameRef.current,
            { scale: 0.72, opacity: 0.25, rotationZ: -8 },
            {
              scale: 1.06,
              opacity: 1,
              rotationZ: 0,
              duration: 0.28,
              ease: "power2.out",
              onComplete: () => {
                gsap.to(frameRef.current, {
                  scale: 0.88,
                  opacity: 0.35,
                  duration: 0.24,
                  ease: "power2.in",
                  onComplete: () => onOpenTransitionComplete?.()
                });
              }
            }
          );
        } else {
          gsap.to(frameRef.current, {
            scale: 0.86,
            opacity: 0.32,
            rotationX: 16,
            duration: 0.34,
            ease: "power3.in",
            onComplete: () => onOpenTransitionComplete?.()
          });
        }
      } else if (phase === "closing") {
        if (reducedMotion) {
          onCloseTransitionComplete?.();
          return;
        }
        gsap.to(frameRef.current, {
          scale: 1,
          opacity: 1,
          rotationX: 6,
          rotationZ: 0,
          duration: 0.42,
          ease: "back.out(1.3)",
          onComplete: () => onCloseTransitionComplete?.()
        });
      } else if (phase === "board") {
        gsap.set(frameRef.current, { scale: 1, opacity: 1 });
      }
    },
    { dependencies: [phase, fromQuestion, reducedMotion] }
  );

  const nextAttackFrom = boardState.nextTurn?.whiteMove?.from || null;
  const nextAttackTo = boardState.nextTurn?.whiteMove?.to || null;

  return (
    <div className="chess-stage-wrap">
      <div ref={frameRef} className={`chess-board-frame ${checkmateAlert ? "chess-board-frame--mate" : ""}`}>
        <div className="chess-board-coords chess-board-coords--top" aria-hidden="true">
          {FILES.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </div>

        <div className="chess-board-middle">
          <div className="chess-board-coords chess-board-coords--side" aria-hidden="true">
            {RANKS.map((r) => (
              <span key={r}>{r}</span>
            ))}
          </div>

          <div className="chess-board" role="grid" aria-label="Grandmaster 9-move checkmate chessboard">
            {RANKS.map((rank, rIdx) =>
              FILES.map((file, cIdx) => {
                const sq = `${file}${rank}`;
                const isLight = (rIdx + cIdx) % 2 === 0;
                const isLastFrom = boardState.lastHighlight?.from === sq;
                const isLastTo = boardState.lastHighlight?.to === sq;
                const isNextFrom = !checkmateAlert && nextAttackFrom === sq;
                const isNextTo = !checkmateAlert && nextAttackTo === sq;
                const isCheck = boardState.checkSquare === sq;

                return (
                  <button
                    key={sq}
                    type="button"
                    disabled={phase !== "board" || (!isNextFrom && !isNextTo)}
                    onClick={() => {
                      if (isNextFrom || isNextTo) onSelectActivePiece?.();
                    }}
                    className={[
                      "chess-square",
                      isLight ? "chess-square--light" : "chess-square--dark",
                      isLastFrom ? "chess-square--last-from" : "",
                      isLastTo ? "chess-square--last-to" : "",
                      isNextFrom ? "chess-square--active-hint" : "",
                      isCheck ? "chess-square--check" : ""
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-label={`Square ${sq}${isNextFrom ? " (Click to open next tactical question)" : ""}`}
                    title={isNextFrom ? "Click active piece to open tactical question" : sq}
                  />
                );
              })
            )}

            <div className="chess-pieces-layer" aria-hidden="true">
              {boardState.pieces.map((p) => {
                const isMatedKing = checkmateAlert && p.color === "b" && p.type === "K";
                const isActiveWhite = !checkmateAlert && nextAttackFrom === p.square;
                return (
                  <div
                    key={p.id}
                    ref={isMatedKing ? kingCheckmateRef : undefined}
                    className={[
                      "chess-piece-slot",
                      isActiveWhite ? "chess-piece-slot--pulse" : "",
                      isMatedKing ? "chess-piece-slot--mated" : ""
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    style={{
                      transform: `translate(${p.col * 100}%, ${p.row * 100}%)`
                    }}
                  >
                    <ChessPieceGlyph type={p.type} color={p.color} size={36} />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="chess-board-coords chess-board-coords--side" aria-hidden="true">
            {RANKS.map((r) => (
              <span key={r}>{r}</span>
            ))}
          </div>
        </div>

        <div className="chess-board-coords chess-board-coords--bottom" aria-hidden="true">
          {FILES.map((f) => (
            <span key={f}>{f}</span>
          ))}
        </div>

        {checkmateAlert && (
          <div className="chess-checkmate-banner" role="status">
            <span className="chess-checkmate-banner__crown">♛</span>
            <div>
              <strong>CHECKMATE!</strong>
              <span>Bonus Dimension Portal Unlocked</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
