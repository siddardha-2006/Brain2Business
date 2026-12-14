import { useEffect, useState } from "react";
import { Button } from "../common/Button.jsx";
import { SafeImage } from "../common/SafeImage.jsx";

export function QuestionForm({ initialQuestion = null, onSubmit, onCancel, saving }) {
  const isEditing = Boolean(initialQuestion);
  const [title, setTitle] = useState("");
  const [questionText, setQuestionText] = useState("");
  const [stage, setStage] = useState("easy");
  const [order, setOrder] = useState(1);
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [answerType, setAnswerType] = useState("pending");
  const [expected, setExpected] = useState("");
  const [mcqOptionsText, setMcqOptionsText] = useState("");
  const [status, setStatus] = useState("draft");
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (initialQuestion) {
      setTitle(initialQuestion.title || "");
      setQuestionText(initialQuestion.questionText || "");
      setStage(initialQuestion.stage || "easy");
      setOrder(initialQuestion.order ?? 1);
      setImageUrl(initialQuestion.imageUrl || "");
      setImageAlt(initialQuestion.imageAlt || "");
      setAnswerType(initialQuestion.answerType || "pending");
      setStatus(initialQuestion.status || "draft");

      const cfg = initialQuestion.answerConfig || {};
      if (initialQuestion.answerType === "mcq") {
        setExpected(cfg.correctOption || "");
        setMcqOptionsText(Array.isArray(cfg.options) ? cfg.options.join("\n") : "");
      } else if (initialQuestion.answerType === "multi_mcq") {
        setExpected(Array.isArray(cfg.correctOptions) ? cfg.correctOptions.join("\n") : "");
        setMcqOptionsText(Array.isArray(cfg.options) ? cfg.options.join("\n") : "");
      } else if (initialQuestion.answerType === "fill_blank") {
        setExpected(
          Array.isArray(cfg.blanks)
            ? cfg.blanks.map((b) => (b.acceptedAnswers || [])[0] || "").join(", ")
            : cfg.expected ?? ""
        );
        setMcqOptionsText(Array.isArray(cfg.options) ? cfg.options.join("\n") : "");
      } else {
        setExpected(cfg.expected ?? "");
        setMcqOptionsText("");
      }
    } else {
      setTitle("");
      setQuestionText("");
      setStage("easy");
      setOrder(1);
      setImageUrl("");
      setImageAlt("");
      setAnswerType("pending");
      setExpected("");
      setMcqOptionsText("");
      setStatus("draft");
    }
  }, [initialQuestion]);

  const handleSubmit = (e) => {
    e.preventDefault();

    let answerConfig = initialQuestion?.answerConfig ? { ...initialQuestion.answerConfig } : {};
    if (answerType === "text" && expected.trim()) {
      answerConfig = { expected: expected.trim(), acceptedAnswers: [expected.trim()], caseSensitive: false };
    } else if (answerType === "numeric" && expected !== "") {
      answerConfig = { expected: Number(expected), tolerance: 0 };
    } else if (answerType === "mcq") {
      const options = mcqOptionsText
        .split("\n")
        .map((o) => o.trim())
        .filter(Boolean);
      answerConfig = { options, correctOption: expected.trim() };
    } else if (answerType === "multi_mcq") {
      const options = mcqOptionsText
        .split("\n")
        .map((o) => o.trim())
        .filter(Boolean);
      const correctOptions = expected
        .split(/[\n,]/)
        .map((o) => o.trim())
        .filter(Boolean);
      answerConfig = { options, correctOptions };
    } else if (answerType === "fill_blank") {
      const options = mcqOptionsText
        .split("\n")
        .map((o) => o.trim())
        .filter(Boolean);
      if (Array.isArray(initialQuestion?.answerConfig?.blanks)) {
        answerConfig = {
          ...initialQuestion.answerConfig,
          ...(options.length > 0 ? { options } : {})
        };
      } else if (expected.trim()) {
        const parts = expected.split(",").map((s) => s.trim()).filter(Boolean);
        answerConfig = {
          ...(options.length > 0 ? { options } : {}),
          blanks: parts.map((ans, idx) => ({
            label: String(idx + 1),
            acceptedAnswers: [ans]
          }))
        };
      }
    }

    onSubmit({
      title: title.trim(),
      questionText: questionText.trim(),
      stage,
      order: Number(order) || 1,
      imageUrl: imageUrl.trim(),
      imageAlt: imageAlt.trim(),
      answerType,
      answerConfig,
      status
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "0.75rem" }}>
        <Button variant="secondary" size="sm" onClick={() => setShowPreview((v) => !v)}>
          {showPreview ? "Back to Editor" : "Preview as Team"}
        </Button>
      </div>

      {showPreview ? (
        <div className="card card--stage" data-stage-theme={stage} style={{ marginBottom: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.6rem" }}>
            <span className="mono" style={{ fontSize: "0.78rem", color: "var(--stage-accent)" }}>
              {stage.toUpperCase()} · Order #{order}
            </span>
            <span className="badge mono">{answerType}</span>
          </div>
          <h4 style={{ fontSize: "1.15rem", marginBottom: "0.5rem" }}>
            {title || `Puzzle #${order}`}
          </h4>
          <p style={{ margin: "0 0 0.85rem", whiteSpace: "pre-wrap" }}>{questionText || "Question text preview..."}</p>
          {imageUrl && (
            <SafeImage
              src={imageUrl}
              alt={imageAlt || title || "Question preview"}
              style={{ maxHeight: 260, marginBottom: "0.75rem" }}
            />
          )}
          <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
            Validation config remains hidden from teams.
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid--2">
            <div className="field">
              <label htmlFor="q-stage">Stage</label>
              <select id="q-stage" className="select" value={stage} onChange={(e) => setStage(e.target.value)}>
                <option value="easy">Stage 1: Easy</option>
                <option value="medium">Stage 2: Medium</option>
                <option value="hard">Stage 3: Hard</option>
                <option value="bonus">Bonus Stage</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="q-order">Order within Stage</label>
              <input
                id="q-order"
                type="number"
                min={0}
                className="input"
                value={order}
                onChange={(e) => setOrder(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="q-title">Title (optional)</label>
            <input
              id="q-title"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Signal Decode"
            />
          </div>

          <div className="field">
            <label htmlFor="q-text">Question Text</label>
            <textarea
              id="q-text"
              rows={4}
              className="textarea"
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              required
              placeholder="Enter puzzle prompt..."
            />
          </div>

          <div className="grid grid--2">
            <div className="field">
              <label htmlFor="q-img">Image URL (HTTPS or Google Drive share link)</label>
              <input
                id="q-img"
                className="input"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://..."
              />
            </div>

            <div className="field">
              <label htmlFor="q-alt">Image Alt Text</label>
              <input
                id="q-alt"
                className="input"
                value={imageAlt}
                onChange={(e) => setImageAlt(e.target.value)}
                placeholder="Accessible description of the image"
              />
            </div>
          </div>

          <div className="grid grid--2">
            <div className="field">
              <label htmlFor="q-type">Answer Type (Modular)</label>
              <select id="q-type" className="select" value={answerType} onChange={(e) => setAnswerType(e.target.value)}>
                <option value="pending">Pending Event Rules</option>
                <option value="mcq">Choose Correct Answer (MCQ)</option>
                <option value="multi_mcq">Multiple Correct Answers</option>
                <option value="fill_blank">Fill in the Blanks</option>
                <option value="text">Enter Text to Verify</option>
                <option value="numeric">Numeric</option>
                <option value="game">Bonus Mini-Game</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="q-status">Status</label>
              <select id="q-status" className="select" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          {(answerType === "mcq" || answerType === "multi_mcq" || answerType === "fill_blank") && (
            <div className="field">
              <label htmlFor="q-options">
                {answerType === "fill_blank"
                  ? "Optional Word Bank Options (one per line)"
                  : "Options (one per line)"}
              </label>
              <textarea
                id="q-options"
                rows={3}
                className="textarea"
                value={mcqOptionsText}
                onChange={(e) => setMcqOptionsText(e.target.value)}
                placeholder={"Option A\nOption B\nOption C"}
              />
            </div>
          )}

          {answerType !== "pending" && (
            <div className="field">
              <label htmlFor="q-expected">
                {answerType === "mcq"
                  ? "Correct Option (server-private)"
                  : "Expected Answer (server-private, optional until rules finalized)"}
              </label>
              <input
                id="q-expected"
                className="input"
                value={expected}
                onChange={(e) => setExpected(e.target.value)}
                placeholder="Stored privately on server only"
              />
            </div>
          )}
        </>
      )}

      <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : isEditing ? "Update Question" : "Create Question"}
        </Button>
      </div>
    </form>
  );
}
