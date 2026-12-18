import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { SafeImage } from "../common/SafeImage.jsx";
import { Button } from "../common/Button.jsx";
import { CeoLogoMemoryGame } from "./CeoLogoMemoryGame.jsx";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const TYPE_LABELS = {
  mcq: "Choose Correct Answer",
  multi_mcq: "Multiple Correct Answers",
  fill_blank: "Fill in the Blanks",
  text: "Enter Text to Verify",
  numeric: "Numeric Answer",
  game: "Interactive Game",
  pending: "Pending Rules"
};

export function QuestionViewer({ question, onSubmit, submitting, feedback }) {
  const [answer, setAnswer] = useState("");
  const [multiAnswers, setMultiAnswers] = useState([]);
  const [blankAnswers, setBlankAnswers] = useState([]);
  const [activeBlankIdx, setActiveBlankIdx] = useState(0);

  const viewerRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const prev = question?.latestSubmission?.submittedAnswer;
    const type = question?.answerType;

    if (type === "multi_mcq") {
      setMultiAnswers(Array.isArray(prev) ? prev.map(String) : []);
      setAnswer("");
      setBlankAnswers([]);
    } else if (type === "fill_blank" && Array.isArray(question?.blanks) && question.blanks.length > 0) {
      const len = question.blanks.length;
      const init = Array.from({ length: len }, (_, i) =>
        Array.isArray(prev) && prev[i] !== undefined ? String(prev[i]) : ""
      );
      setBlankAnswers(init);
      setActiveBlankIdx(0);
      setAnswer("");
      setMultiAnswers([]);
    } else {
      setAnswer(prev !== undefined && prev !== null && !Array.isArray(prev) ? String(prev) : "");
      setMultiAnswers([]);
      setBlankAnswers([]);
    }
  }, [question?._id, question?.answerType, question?.blanks]);

  useGSAP(
    () => {
      if (reducedMotion || !viewerRef.current) return;
      gsap.fromTo(
        viewerRef.current,
        { opacity: 0, scale: 0.96, y: 12 },
        { opacity: 1, scale: 1, y: 0, duration: 0.32, ease: "power2.out" }
      );
    },
    { dependencies: [question?._id, reducedMotion] }
  );

  if (!question) return null;

  const type = question.answerType || "pending";
  const isLockedSubmitted = Boolean(question.isCompleted || question.latestSubmission);
  const hasStructuredBlanks =
    type === "fill_blank" && Array.isArray(question.blanks) && question.blanks.length > 0;

  const canSubmit = (() => {
    if (isLockedSubmitted) return false;
    if (type === "multi_mcq") return multiAnswers.length > 0;
    if (hasStructuredBlanks) {
      return (
        blankAnswers.length === question.blanks.length &&
        blankAnswers.every((v) => String(v).trim().length > 0)
      );
    }
    if (type === "game") return true;
    return String(answer).trim().length > 0;
  })();

  const handleToggleMulti = (opt) => {
    if (isLockedSubmitted) return;
    const val = String(opt);
    setMultiAnswers((prev) =>
      prev.includes(val) ? prev.filter((item) => item !== val) : [...prev, val]
    );
  };

  const handleBlankChange = (idx, value) => {
    if (isLockedSubmitted) return;
    setBlankAnswers((prev) => prev.map((v, i) => (i === idx ? value : v)));
  };

  const handlePickWordBank = (opt) => {
    if (isLockedSubmitted) return;
    if (!hasStructuredBlanks) {
      setAnswer(String(opt));
      return;
    }
    const emptyIdx = blankAnswers.findIndex((v) => !String(v).trim());
    const targetIdx =
      activeBlankIdx >= 0 && activeBlankIdx < blankAnswers.length
        ? activeBlankIdx
        : emptyIdx >= 0
          ? emptyIdx
          : 0;
    handleBlankChange(targetIdx, String(opt));
    setActiveBlankIdx((targetIdx + 1) % blankAnswers.length);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!canSubmit || isLockedSubmitted) return;
    if (type === "multi_mcq") {
      onSubmit(question._id, multiAnswers);
    } else if (hasStructuredBlanks) {
      onSubmit(
        question._id,
        blankAnswers.map((v) => String(v).trim())
      );
    } else if (type === "game") {
      onSubmit(question._id, { completed: true });
    } else {
      onSubmit(question._id, answer);
    }
  };

  return (
    <div
      ref={viewerRef}
      className="card card--stage"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        textAlign: "center",
        gap: "1.1rem",
        width: "100%"
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "0.45rem"
        }}
      >
        <h2 style={{ fontSize: "1.35rem", margin: 0 }}>{question.title || "Puzzle Challenge"}</h2>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", justifyContent: "center", flexWrap: "wrap" }}>
          <span className="badge mono">{TYPE_LABELS[type] || type}</span>
          {isLockedSubmitted && (
            <span className="badge badge--completed">Attempted · Submitted</span>
          )}
        </div>
      </div>

      <p
        style={{
          margin: 0,
          fontSize: "1.02rem",
          color: "var(--text-primary)",
          whiteSpace: "pre-wrap",
          maxWidth: "56ch",
          lineHeight: 1.55
        }}
      >
        {question.questionText}
      </p>

      {Array.isArray(question.tables) && question.tables.length > 0 && (
        <div className="qv-tables-stack">
          {question.tables.map((tbl, tIdx) => (
            <div key={tIdx} className="qv-table-wrap">
              {tbl.caption && <div className="qv-table__caption">{tbl.caption}</div>}
              <table className="qv-table">
                {Array.isArray(tbl.headers) && tbl.headers.length > 0 && (
                  <thead>
                    <tr>
                      {tbl.headers.map((h, hIdx) => (
                        <th key={hIdx}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {(tbl.rows || []).map((row, rIdx) => (
                    <tr key={rIdx}>
                      {row.map((cell, cIdx) => (
                        <td key={cIdx}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {question.imageUrl && (
        <div style={{ maxWidth: 320, width: "100%", display: "flex", justifyContent: "center" }}>
          <SafeImage
            src={question.imageUrl}
            alt={question.imageAlt || question.title || "Puzzle reference visual"}
            fallbackText="Question image could not be loaded. Continue using the prompt text or notify an organizer."
            style={{
              maxHeight: 240,
              width: "100%",
              background: "#ffffff",
              padding: "0.45rem",
              border: "1px solid var(--border-subtle)"
            }}
          />
        </div>
      )}

      <form
        onSubmit={handleFormSubmit}
        style={{
          width: "100%",
          maxWidth: 500,
          display: "flex",
          flexDirection: "column",
          gap: "0.9rem"
        }}
      >
        {/* Interactive Game Challenge */}
        {type === "game" && question.gameConfig?.gameId === "ceo_logo_match" ? (
          <CeoLogoMemoryGame
            isSolved={isLockedSubmitted}
            submitting={submitting}
            onComplete={(gameResult) => onSubmit?.(question._id, gameResult)}
          />
        ) : type === "mcq" && Array.isArray(question.options) && question.options.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", textAlign: "left" }}>
            <span style={{ fontSize: "0.84rem", fontWeight: 600, color: "var(--text-secondary)", textAlign: "center" }}>
              Choose the correct answer
            </span>
            {question.options.map((opt, idx) => {
              const selected = String(answer) === String(opt);
              return (
                <label
                  key={idx}
                  className={`qv-option ${selected ? "qv-option--selected" : ""}`}
                >
                  <input
                    type="radio"
                    name={`q-${question._id}`}
                    value={String(opt)}
                    checked={selected}
                    disabled={isLockedSubmitted}
                    onChange={(e) => setAnswer(e.target.value)}
                  />
                  <span>{String(opt)}</span>
                </label>
              );
            })}
          </div>
        ) : type === "multi_mcq" && Array.isArray(question.options) && question.options.length > 0 ? (
          /* Multiple Correct Answers MCQ */
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", textAlign: "left" }}>
            <span style={{ fontSize: "0.84rem", fontWeight: 600, color: "var(--text-secondary)", textAlign: "center" }}>
              Select all correct answers
            </span>
            {question.options.map((opt, idx) => {
              const checked = multiAnswers.includes(String(opt));
              return (
                <label
                  key={idx}
                  className={`qv-option ${checked ? "qv-option--selected" : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isLockedSubmitted}
                    onChange={() => handleToggleMulti(opt)}
                  />
                  <span>{String(opt)}</span>
                </label>
              );
            })}
          </div>
        ) : hasStructuredBlanks ? (
          /* Multi-Blank / Unscramble Fill-in-the-Blanks */
          <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem", textAlign: "left" }}>
            {Array.isArray(question.options) && question.options.length > 0 && (
              <div className="qv-wordbank">
                <span className="qv-wordbank__label">Click a choice to fill active blank:</span>
                <div className="qv-wordbank__chips">
                  {question.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isLockedSubmitted}
                      className="qv-wordbank-chip"
                      onClick={() => handlePickWordBank(opt)}
                    >
                      {String(opt)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {question.blanks.map((blank, idx) => (
              <div key={idx} className="field" style={{ marginBottom: 0 }}>
                <label htmlFor={`blank-${question._id}-${idx}`} style={{ fontSize: "0.84rem" }}>
                  <strong>{blank.label})</strong>{" "}
                  {blank.prompt ? <span style={{ color: "var(--text-primary)" }}>{blank.prompt}</span> : ""}
                </label>
                {Array.isArray(blank.choices) && blank.choices.length > 0 ? (
                  <select
                    id={`blank-${question._id}-${idx}`}
                    className="select"
                    value={blankAnswers[idx] || ""}
                    disabled={isLockedSubmitted}
                    onFocus={() => setActiveBlankIdx(idx)}
                    onChange={(e) => handleBlankChange(idx, e.target.value)}
                    required
                  >
                    <option value="">-- Choose for {blank.label} --</option>
                    {blank.choices.map((ch, cIdx) => (
                      <option key={cIdx} value={String(ch)}>
                        {String(ch)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={`blank-${question._id}-${idx}`}
                    type="text"
                    className="input"
                    placeholder={`Enter answer for ${blank.label}...`}
                    value={blankAnswers[idx] || ""}
                    disabled={isLockedSubmitted}
                    onFocus={() => setActiveBlankIdx(idx)}
                    onChange={(e) => handleBlankChange(idx, e.target.value)}
                    required
                  />
                )}
              </div>
            ))}
          </div>
        ) : (
          /* Text Verification / Single Fill Blank / Numeric */
          <div className="field" style={{ marginBottom: 0, textAlign: "center" }}>
            <label htmlFor={`answer-${question._id}`}>
              Your Answer{" "}
              {type === "numeric"
                ? "(Numeric)"
                : type === "pending"
                  ? "(Pending Final Validation Rules)"
                  : ""}
            </label>
            <input
              id={`answer-${question._id}`}
              type={type === "numeric" ? "number" : "text"}
              className="input"
              style={{ textAlign: "center" }}
              placeholder="Enter your team's answer..."
              value={answer}
              disabled={isLockedSubmitted}
              onChange={(e) => setAnswer(e.target.value)}
              required
            />
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.55rem" }}>
          {isLockedSubmitted ? (
            <div
              className="alert alert--info"
              style={{ width: "100%", fontWeight: 600 }}
              role="status"
            >
              Answer recorded as attempted! Only one submission is allowed per question.
            </div>
          ) : type !== "game" ? (
            <Button type="submit" disabled={submitting || !canSubmit} style={{ minWidth: 180 }}>
              {submitting ? "Submitting..." : "Submit Answer"}
            </Button>
          ) : null}
        </div>
      </form>

      {feedback && (feedback.type === "error" || feedback.isStageComplete || !isLockedSubmitted) && (
        <div
          className={`alert ${feedback.type === "error" ? "alert--error" : "alert--info"}`}
          style={{ width: "100%", maxWidth: 500 }}
          role="status"
        >
          {feedback.message}
        </div>
      )}
    </div>
  );
}
