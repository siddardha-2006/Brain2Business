import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { api } from "../../services/api.js";
import { STAGE_META } from "../../utils/stageMeta.js";
import { Loader } from "../../components/common/Loader.jsx";
import { Button } from "../../components/common/Button.jsx";
import { Modal } from "../../components/common/Modal.jsx";
import { GoldTreasureChest } from "../../components/team/GoldTreasureChest.jsx";
import { ThrowableHeading } from "../../components/team/ThrowableHeading.jsx";
import { QuestionViewer } from "../../components/team/QuestionViewer.jsx";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";
import { resolveActiveStage } from "./TeamLogin.jsx";

export function BonusStageView() {
  const meta = STAGE_META.bonus;
  const [questions, setQuestions] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [phase, setPhase] = useState("board"); // "board" | "question" | "closing"
  const [justUnlockedIndex, setJustUnlockedIndex] = useState(null);

  const [loading, setLoading] = useState(true);
  const [lockedMessage, setLockedMessage] = useState("");
  const [fallbackStage, setFallbackStage] = useState("hard");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const portalTimerRef = useRef(null);
  const victoryRef = useRef(null);
  const navigate = useNavigate();
  const outletCtx = useOutletContext();
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => () => clearTimeout(portalTimerRef.current), []);

  const loadStage = async () => {
    setLoading(true);
    setLockedMessage("");
    setError("");
    setFeedback(null);
    setSelectedIndex(null);
    setPhase("board");
    setJustUnlockedIndex(null);

    try {
      const { data } = await api.get("/team/stages/bonus/questions");
      // Strictly cap Bonus Stage to 3 questions / Gold Treasure Boxes
      setQuestions((data.questions || []).slice(0, 3));
    } catch (err) {
      if (err.response?.status === 403) {
        setLockedMessage(err.response?.data?.message || meta.prerequisiteText);
        try {
          const prog = await api.get("/team/progress");
          setFallbackStage(resolveActiveStage(prog.data.progress?.stageStatus));
        } catch {
          setFallbackStage("hard");
        }
      } else {
        setError(err.response?.data?.message || "Failed to load bonus stage.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStage();
  }, []);

  const unlockedCount = questions.filter(
    (q) => q.isCompleted && q.latestSubmission?.isCorrect !== false
  ).length;
  const allUnlocked = questions.length > 0 && unlockedCount >= questions.length;

  const openVictoryPortal = useCallback(() => {
    if (outletCtx?.navigateWithPortal) {
      outletCtx.navigateWithPortal("/team/dashboard", "map");
    } else {
      navigate("/team/dashboard");
    }
  }, [outletCtx, navigate]);

  useGSAP(
    () => {
      if (!allUnlocked || reducedMotion || !victoryRef.current) return;
      gsap.fromTo(
        victoryRef.current,
        { scale: 0.9, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.45, ease: "back.out(1.4)" }
      );
    },
    { dependencies: [allUnlocked, reducedMotion] }
  );

  const handleOpenChest = useCallback(
    (idx) => {
      if (idx < 0 || idx >= questions.length || phase === "closing") return;
      setFeedback(null);
      setSelectedIndex(idx);
      setPhase("question");
    },
    [questions.length, phase]
  );

  const handleCloseQuestion = useCallback(() => {
    if (phase === "closing") return;
    setSelectedIndex(null);
    setFeedback(null);
    setPhase("board");
  }, [phase]);

  const handleSubmitAnswer = async (questionId, answer) => {
    setSubmitting(true);
    setFeedback(null);
    const wasAllUnlocked = allUnlocked;

    try {
      const { data } = await api.post(`/team/questions/${questionId}/submit`, { answer });

      const completedIds = data.progress?.completedQuestionIds || [];
      let unlockedBoxIdx = null;
      const updated = questions.map((q, idx) => {
        if (q._id !== questionId) return q;
        const wasUnlocked = q.isCompleted && q.latestSubmission?.isCorrect !== false;
        const isCompleted = completedIds.some((id) => String(id) === String(questionId));
        if (!wasUnlocked && isCompleted && data.submission?.isCorrect !== false) {
          unlockedBoxIdx = idx;
        }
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
      setQuestions(updated);
      outletCtx?.refreshProgress?.();

      const nowUnlockedCount = updated.filter(
        (q) => q.isCompleted && q.latestSubmission?.isCorrect !== false
      ).length;
      const allStagesCompleted =
        data.progress?.stageStatus?.bonus === "completed" ||
        (updated.length > 0 && nowUnlockedCount >= updated.length);

      if (!wasAllUnlocked && allStagesCompleted) {
        if (unlockedBoxIdx !== null) setJustUnlockedIndex(unlockedBoxIdx);
        setFeedback({
          type: "success",
          isCorrect: true,
          message: "All Gold Treasure Boxes unlocked! Opening Level Map Portal..."
        });
        portalTimerRef.current = setTimeout(() => {
          setSelectedIndex(null);
          setFeedback(null);
          setPhase("board");
          portalTimerRef.current = setTimeout(() => {
            openVictoryPortal();
          }, 1150);
        }, 620);
      } else if (unlockedBoxIdx !== null) {
        setJustUnlockedIndex(unlockedBoxIdx);
        setFeedback({
          type: "success",
          isCorrect: true,
          message: `Gold Treasure Box ${unlockedBoxIdx + 1} unlocked!`
        });
        setTimeout(() => {
          setSelectedIndex(null);
          setFeedback(null);
          setPhase("board");
        }, 720);
      } else {
        setFeedback({
          type: "success",
          isCorrect: data.submission?.isCorrect,
          message: data.submission?.feedback || "Answer submitted."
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

  if (loading) return <Loader label="Opening Golden Bonus Vault..." />;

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
    phase === "question" && selectedIndex !== null ? questions[selectedIndex] : null;

  return (
    <>
      <div className="bonus-arena">
        <div className="bonus-arena__header">
          <ThrowableHeading text={meta.puzzleHeading || "Bonus Vault"} />
          <div className={`bonus-status-pill ${allUnlocked ? "bonus-status-pill--complete" : ""}`}>
            {allUnlocked
              ? `All ${questions.length} Gold Treasure Boxes Unlocked!`
              : `Gold Treasure Boxes Unlocked: ${unlockedCount} / ${questions.length}`}
          </div>
        </div>

        <div className="treasure-grid" role="list" aria-label="Gold Treasure Boxes">
          {questions.map((q, idx) => {
            const isUnlocked = q.isCompleted && q.latestSubmission?.isCorrect !== false;
            return (
              <div key={q._id} role="listitem">
                <GoldTreasureChest
                  index={idx}
                  isUnlocked={isUnlocked}
                  justUnlocked={justUnlockedIndex === idx}
                  disabled={phase !== "board"}
                  onOpen={() => handleOpenChest(idx)}
                />
              </div>
            );
          })}
        </div>

        {allUnlocked && (
          <div ref={victoryRef} className="bonus-victory-banner">
            <strong>Grand Treasure Claimed</strong>
            <span>You conquered all 3 Gold Treasure Boxes across the B2B Arena.</span>
            <Button size="sm" onClick={openVictoryPortal} style={{ marginTop: "0.45rem" }}>
              Open Summit on Level Map
            </Button>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(activeQuestion)}
        title={activeQuestion ? `Gold Treasure Box ${selectedIndex + 1}` : ""}
        maxWidth={activeQuestion?.answerType === "game" ? 780 : 680}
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
                disabled={questions.length <= 1}
                onClick={() =>
                  handleOpenChest((selectedIndex - 1 + questions.length) % questions.length)
                }
              >
                ← Previous
              </Button>
              <span
                className="mono"
                style={{ fontSize: "0.82rem", color: "var(--text-secondary)", minWidth: 80, textAlign: "center" }}
              >
                Box {selectedIndex + 1} / {questions.length}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={questions.length <= 1}
                onClick={() => handleOpenChest((selectedIndex + 1) % questions.length)}
              >
                Next →
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
