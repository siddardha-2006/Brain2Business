import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { api } from "../../services/api.js";
import { STAGE_META } from "../../utils/stageMeta.js";
import { Loader } from "../../components/common/Loader.jsx";
import { Button } from "../../components/common/Button.jsx";
import { Modal } from "../../components/common/Modal.jsx";
import { ChessBoardPuzzle } from "../../components/team/ChessBoardPuzzle.jsx";
import { ThrowableHeading } from "../../components/team/ThrowableHeading.jsx";
import { QuestionViewer } from "../../components/team/QuestionViewer.jsx";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";
import { resolveActiveStage } from "./TeamLogin.jsx";

export function HardStageView() {
  const meta = STAGE_META.hard;
  const [questions, setQuestions] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [phase, setPhase] = useState("board"); // "board" | "opening" | "question" | "closing"
  const [pendingIndex, setPendingIndex] = useState(null);
  const [fromQuestion, setFromQuestion] = useState(false);

  const [loading, setLoading] = useState(true);
  const [lockedMessage, setLockedMessage] = useState("");
  const [fallbackStage, setFallbackStage] = useState("medium");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [unlockedStage, setUnlockedStage] = useState(null);
  const [bonusReady, setBonusReady] = useState(false);
  const [replayTick, setReplayTick] = useState(0);

  const shouldAutoPortalBonusRef = useRef(false);
  const unlockModalRef = useRef(null);
  const navigate = useNavigate();
  const outletCtx = useOutletContext();
  const reducedMotion = usePrefersReducedMotion();

  const loadStage = async () => {
    setLoading(true);
    setLockedMessage("");
    setError("");
    setFeedback(null);
    setSelectedIndex(null);
    setPendingIndex(null);
    setFromQuestion(false);
    setPhase("board");
    setUnlockedStage(null);
    shouldAutoPortalBonusRef.current = false;

    try {
      const [{ data }, progRes] = await Promise.all([
        api.get("/team/stages/hard/questions"),
        api.get("/team/progress").catch(() => ({ data: {} }))
      ]);
      setQuestions((data.questions || []).slice(0, 9));
      const bonusStatus = progRes?.data?.progress?.stageStatus?.bonus;
      setBonusReady(bonusStatus === "available" || bonusStatus === "completed");
    } catch (err) {
      if (err.response?.status === 403) {
        setLockedMessage(err.response?.data?.message || meta.prerequisiteText);
        try {
          const prog = await api.get("/team/progress");
          setFallbackStage(resolveActiveStage(prog.data.progress?.stageStatus));
        } catch {
          setFallbackStage("medium");
        }
      } else {
        setError(err.response?.data?.message || "Failed to load stage.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStage();
  }, []);

  useGSAP(
    () => {
      if (reducedMotion || !unlockedStage || !unlockModalRef.current) return;
      gsap.fromTo(
        unlockModalRef.current,
        { opacity: 0, scale: 0.94 },
        { opacity: 1, scale: 1, duration: 0.38, ease: "back.out(1.5)" }
      );
    },
    { dependencies: [unlockedStage, reducedMotion] }
  );

  // Every correctly solved question triggers one grandmaster chess turn (up to 9 moves -> Checkmate)
  const solvedMoves = Math.min(
    9,
    questions.filter((q) => q.isCompleted && q.latestSubmission?.isCorrect !== false).length
  );

  const openPortalToBonus = useCallback(() => {
    const target = STAGE_META.bonus.route;
    if (outletCtx?.navigateWithPortal) {
      outletCtx.navigateWithPortal(target, "bonus");
    } else {
      navigate(target);
    }
  }, [outletCtx, navigate]);

  const handleSelectQuestion = useCallback(
    (idx) => {
      if (idx < 0 || idx >= questions.length || phase === "opening" || phase === "closing") return;
      const switchingFromModal = phase === "question";
      setFeedback(null);
      setSelectedIndex(null);
      setFromQuestion(switchingFromModal);
      setPendingIndex(idx);
      setPhase("opening");
    },
    [questions.length, phase]
  );

  const handleSelectNextUnsolved = useCallback(() => {
    const nextIdx = questions.findIndex(
      (q) => !(q.isCompleted && q.latestSubmission?.isCorrect !== false)
    );
    if (nextIdx >= 0) {
      handleSelectQuestion(nextIdx);
    } else if (questions.length > 0) {
      handleSelectQuestion(0);
    }
  }, [questions, handleSelectQuestion]);

  const handleOpenComplete = useCallback(() => {
    setSelectedIndex(pendingIndex);
    setPhase("question");
  }, [pendingIndex]);

  const handleCloseQuestion = useCallback(() => {
    if (phase === "closing") return;
    if (reducedMotion) {
      setSelectedIndex(null);
      setPendingIndex(null);
      setFromQuestion(false);
      setFeedback(null);
      setPhase("board");
      return;
    }
    setPhase("closing");
  }, [phase, reducedMotion]);

  const handleCloseComplete = useCallback(() => {
    setSelectedIndex(null);
    setPendingIndex(null);
    setFromQuestion(false);
    setFeedback(null);
    setPhase("board");
  }, []);

  const handleCheckmateComplete = useCallback(() => {
    setBonusReady(true);
    if (shouldAutoPortalBonusRef.current) {
      shouldAutoPortalBonusRef.current = false;
      openPortalToBonus();
    }
  }, [openPortalToBonus]);

  const handleSubmitAnswer = async (questionId, answer) => {
    setSubmitting(true);
    setFeedback(null);
    const prevSolvedCount = solvedMoves;

    try {
      const { data } = await api.post(`/team/questions/${questionId}/submit`, { answer });

      const completedIds = data.progress?.completedQuestionIds || [];
      const updatedList = questions.map((q) => {
        if (q._id !== questionId) return q;
        const isCompleted = completedIds.some((id) => String(id) === String(questionId));
        return {
          ...q,
          isCompleted,
          remainingPoints:
            data.submission?.remainingPoints !== undefined
              ? data.submission.remainingPoints
              : q.remainingPoints,
          wrongAttempts:
            data.submission?.wrongAttempts !== undefined
              ? data.submission.wrongAttempts
              : q.wrongAttempts,
          latestSubmission: {
            submittedAnswer: answer,
            isCorrect: data.submission?.isCorrect,
            validationStatus: data.submission?.validationStatus,
            submittedAt: data.submission?.submittedAt
          }
        };
      });
      setQuestions(updatedList);

      const nextSolvedCount = Math.min(
        9,
        updatedList.filter((q) => q.isCompleted && q.latestSubmission?.isCorrect !== false).length
      );
      const unlockedBonus =
        Array.isArray(data.unlockedStages) && data.unlockedStages.includes("bonus");

      if (unlockedBonus) {
        setBonusReady(true);
      }

      outletCtx?.refreshProgress?.();

      const completedFinalMove =
        prevSolvedCount < 9 && (nextSolvedCount >= 9 || unlockedBonus);

      if (completedFinalMove) {
        shouldAutoPortalBonusRef.current = true;
        setFeedback({
          type: "success",
          isCorrect: true,
          message: "Final answer solved! Executing Checkmate and opening the Bonus Portal..."
        });
        setTimeout(() => {
          setPhase("closing");
        }, 580);
      } else {
        if (Array.isArray(data.unlockedStages) && data.unlockedStages.length > 0) {
          setUnlockedStage(data.unlockedStages[0]);
        }
        setFeedback({
          type: "success",
          isCorrect: data.submission?.isCorrect,
          message:
            nextSolvedCount > prevSolvedCount
              ? `${data.submission?.feedback || "Correct!"} Close to see the next chess piece move.`
              : data.submission?.feedback || "Answer submitted."
        });
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Submission failed."
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader label="Entering Grandmaster Board (Hard)..." />;

  if (lockedMessage) {
    return (
      <div className="card card--stage" style={{ maxWidth: 460, width: "100%", textAlign: "center" }}>
        <span className="badge badge--locked" style={{ marginBottom: "0.75rem" }}>
          Stage Locked
        </span>
        <h1 style={{ fontSize: "1.45rem", marginBottom: "0.5rem" }}>
          {meta.number}: {meta.label} is Locked
        </h1>
        <p style={{ color: "var(--text-secondary)", marginBottom: "1.35rem" }}>{lockedMessage}</p>
        <Button
          onClick={() => {
            const target = `/team/stage/${fallbackStage}`;
            if (outletCtx?.navigateWithPortal) {
              outletCtx.navigateWithPortal(target, fallbackStage);
            } else {
              navigate(target, { replace: true });
            }
          }}
        >
          Return to Active Puzzle
        </Button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert--error" style={{ maxWidth: 480, width: "100%" }}>
        {error}
      </div>
    );
  }

  const activeQuestion =
    (phase === "question" || phase === "closing") && selectedIndex !== null
      ? questions[selectedIndex]
      : null;

  return (
    <>
      <div className="chess-arena">
        <div className="chess-arena__header">
          <ThrowableHeading text={meta.puzzleHeading || "Puzzle 3"} />
          <div className="chess-status-row">
            <div className={`chess-status-pill ${solvedMoves >= 9 ? "chess-status-pill--mate" : ""}`}>
              {solvedMoves >= 9
                ? "Checkmate! (9 / 9 Solved)"
                : `${solvedMoves} / 9 Solved`}
            </div>
            {(solvedMoves >= 9 || bonusReady) && (
              <Button variant="primary" size="sm" onClick={openPortalToBonus}>
                Open Bonus Portal
              </Button>
            )}
            {solvedMoves >= 9 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setReplayTick((t) => t + 1)}
              >
                Replay Checkmate
              </Button>
            )}
          </div>
        </div>

        <ChessBoardPuzzle
          solvedSteps={solvedMoves}
          phase={phase}
          fromQuestion={fromQuestion}
          replayTick={replayTick}
          onSelectActivePiece={handleSelectNextUnsolved}
          onOpenTransitionComplete={handleOpenComplete}
          onCloseTransitionComplete={handleCloseComplete}
          onCheckmateComplete={handleCheckmateComplete}
        />

        {/* 9 Question Number Buttons */}
        <div className="chess-move-dock" role="navigation" aria-label="Stage 3 chess questions">
          {questions.map((q, idx) => {
            const isSolved = q.isCompleted && q.latestSubmission?.isCorrect !== false;
            return (
              <button
                key={q._id}
                type="button"
                disabled={phase === "opening" || phase === "closing"}
                onClick={() => handleSelectQuestion(idx)}
                className={`chess-move-chip ${isSolved ? "chess-move-chip--solved" : ""}`}
                aria-label={`Question ${idx + 1}${isSolved ? " (Solved)" : ""}`}
              >
                <span className="chess-move-chip__num mono">{idx + 1}</span>
                {isSolved && <span className="chess-move-chip__check">✓</span>}
              </button>
            );
          })}
        </div>
      </div>

      <Modal
        open={Boolean(activeQuestion)}
        closing={phase === "closing"}
        title={activeQuestion ? activeQuestion.title || "Grandmaster Challenge" : ""}
        onClose={handleCloseQuestion}
      >
        {activeQuestion && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem" }}>
            <QuestionViewer
              question={activeQuestion}
              onSubmit={handleSubmitAnswer}
              submitting={submitting}
              feedback={feedback}
            />

            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem" }}>
              <Button
                variant="secondary"
                size="sm"
                disabled={phase === "opening" || phase === "closing" || questions.length <= 1}
                onClick={() =>
                  handleSelectQuestion((selectedIndex - 1 + questions.length) % questions.length)
                }
              >
                ← Previous
              </Button>
              <span
                className="mono"
                style={{ fontSize: "0.82rem", color: "var(--text-secondary)", minWidth: 80, textAlign: "center" }}
              >
                {selectedIndex + 1} / {questions.length}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={phase === "opening" || phase === "closing" || questions.length <= 1}
                onClick={() => handleSelectQuestion((selectedIndex + 1) % questions.length)}
              >
                Next →
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(unlockedStage)}
        title="Checkmate! Bonus Stage Unlocked"
        onClose={() => setUnlockedStage(null)}
      >
        {unlockedStage && (
          <div ref={unlockModalRef} style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              All 9 questions of <strong>{meta.label}</strong> are solved and the opponent
              King is checkmated. <strong>{STAGE_META[unlockedStage]?.label}</strong> is unlocked.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <Button variant="secondary" onClick={() => setUnlockedStage(null)}>
                Stay Here
              </Button>
              <Button
                onClick={() => {
                  const nextStage = unlockedStage;
                  const target = STAGE_META[nextStage]?.route;
                  setUnlockedStage(null);
                  if (target) {
                    if (outletCtx?.navigateWithPortal) {
                      outletCtx.navigateWithPortal(target, nextStage);
                    } else {
                      navigate(target);
                    }
                  }
                }}
              >
                Enter {STAGE_META[unlockedStage]?.label} Portal
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
