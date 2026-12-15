import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { api } from "../../services/api.js";
import { STAGE_META } from "../../utils/stageMeta.js";
import { Loader } from "../../components/common/Loader.jsx";
import { Button } from "../../components/common/Button.jsx";
import { Modal } from "../../components/common/Modal.jsx";
import { RubiksCube } from "../../components/team/RubiksCube.jsx";
import { FloatingMysteryTags } from "../../components/team/FloatingMysteryTags.jsx";
import { WaterFishAndRod } from "../../components/team/WaterFishAndRod.jsx";
import { ThrowableHeading } from "../../components/team/ThrowableHeading.jsx";
import { QuestionViewer } from "../../components/team/QuestionViewer.jsx";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";
import { resolveActiveStage } from "./TeamLogin.jsx";

export function MediumStageView() {
  const meta = STAGE_META.medium;
  const [questions, setQuestions] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [phase, setPhase] = useState("board"); // "board" | "blasting" | "question" | "closing"
  const [pendingIndex, setPendingIndex] = useState(null);
  const [fromQuestion, setFromQuestion] = useState(false);

  const [loading, setLoading] = useState(true);
  const [lockedMessage, setLockedMessage] = useState("");
  const [fallbackStage, setFallbackStage] = useState("easy");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [unlockedStage, setUnlockedStage] = useState(null);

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

    try {
      const { data } = await api.get("/team/stages/medium/questions");
      setQuestions((data.questions || []).slice(0, 9));
    } catch (err) {
      if (err.response?.status === 403) {
        setLockedMessage(err.response?.data?.message || meta.prerequisiteText);
        try {
          const prog = await api.get("/team/progress");
          setFallbackStage(resolveActiveStage(prog.data.progress?.stageStatus));
        } catch {
          setFallbackStage("easy");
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

  // Every correctly solved (or pending-rules completed) question solves 1 move (up to 9 moves)
  const solvedMoves = Math.min(
    9,
    questions.filter((q) => q.isCompleted && q.latestSubmission?.isCorrect !== false).length
  );

  const handleSelectMysteryButton = useCallback(
    (idx) => {
      if (idx < 0 || idx >= questions.length || phase === "blasting" || phase === "closing") return;
      const switchingFromModal = phase === "question";
      setFeedback(null);
      setSelectedIndex(null);
      setFromQuestion(switchingFromModal);
      setPendingIndex(idx);
      setPhase("blasting");
    },
    [questions.length, phase]
  );

  const handleBlastComplete = useCallback(() => {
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

  const portalTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (portalTimerRef.current) clearTimeout(portalTimerRef.current);
    };
  }, []);

  const openMapPortal = useCallback(() => {
    if (outletCtx?.navigateWithPortal) {
      outletCtx.navigateWithPortal("/team/dashboard", "map");
    } else {
      navigate("/team/dashboard");
    }
  }, [outletCtx, navigate]);

  const handleCloseComplete = useCallback(() => {
    setSelectedIndex(null);
    setPendingIndex(null);
    setFromQuestion(false);
    setFeedback(null);
    setPhase("board");
  }, []);

  const handleSubmitAnswer = async (questionId, answer) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data } = await api.post(`/team/questions/${questionId}/submit`, { answer });

      setQuestions((prev) =>
        prev.map((q) => {
          if (q._id !== questionId) return q;
          const completedIds = data.progress?.completedQuestionIds || [];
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
        })
      );

      if (Array.isArray(data.unlockedStages) && data.unlockedStages.length > 0) {
        if (portalTimerRef.current) clearTimeout(portalTimerRef.current);
        portalTimerRef.current = setTimeout(() => {
          handleCloseQuestion();
          portalTimerRef.current = setTimeout(() => {
            openMapPortal();
          }, 580);
        }, 820);
      }

      outletCtx?.refreshProgress?.();

      setFeedback({
        type: "success",
        isCorrect: data.submission?.isCorrect,
        message:
          Array.isArray(data.unlockedStages) && data.unlockedStages.length > 0
            ? "Rubik's Cube solved! Opening Portal to the Level Map..."
            : data.submission?.feedback || "Answer submitted."
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.response?.data?.message || "Submission failed."
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <Loader label="Diving into Puzzle 2..." />;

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
      <div className="medium-arena">
        <ThrowableHeading text={meta.puzzleHeading || "Puzzle 2"} />

        <div className="rubik-status-pill">
          {solvedMoves >= 9
            ? "Rubik's Cube Solved (9 / 9 Moves)"
            : `Cube Auto-Solve: ${solvedMoves} / 9 Moves`}
        </div>

        <RubiksCube
          solvedSteps={solvedMoves}
          phase={phase}
          fromQuestion={fromQuestion}
          onBlastComplete={handleBlastComplete}
          onCloseComplete={handleCloseComplete}
        />
      </div>

      <WaterFishAndRod phase={phase} />

      <FloatingMysteryTags
        questions={questions}
        phase={phase}
        onSelect={handleSelectMysteryButton}
      />

      <Modal
        open={Boolean(activeQuestion)}
        closing={phase === "closing"}
        title={activeQuestion ? activeQuestion.title || "Puzzle Challenge" : ""}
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
                disabled={selectedIndex <= 0}
                onClick={() => handleSelectMysteryButton(selectedIndex - 1)}
              >
                ← Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={selectedIndex >= questions.length - 1}
                onClick={() => handleSelectMysteryButton(selectedIndex + 1)}
              >
                Next →
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(unlockedStage)}
        title={
          unlockedStage === "bonus"
            ? "Bonus Stage Unlocked!"
            : `${STAGE_META[unlockedStage]?.number || "Next Stage"} Unlocked!`
        }
        onClose={() => setUnlockedStage(null)}
      >
        {unlockedStage && (
          <div ref={unlockModalRef} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <p style={{ margin: 0, color: "var(--text-secondary)" }}>
              All questions of <strong>{meta.label}</strong> are solved and the Rubik&apos;s Cube is
              complete.{" "}
              <strong>
                {STAGE_META[unlockedStage]?.number}: {STAGE_META[unlockedStage]?.label}
              </strong>{" "}
              is now unlocked on the server.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
              <Button variant="secondary" onClick={() => setUnlockedStage(null)}>
                Stay Here
              </Button>
              <Button
                onClick={() => {
                  setUnlockedStage(null);
                  openMapPortal();
                }}
              >
                Open Level Map
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
