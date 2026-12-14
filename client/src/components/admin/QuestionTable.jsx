import { Button } from "../common/Button.jsx";

export function QuestionTable({ questions, onEdit, onTogglePublish, onArchive }) {
  if (!questions.length) {
    return (
      <div className="card">
        <p style={{ margin: 0, color: "var(--text-secondary)" }}>
          No questions match the current filter.
        </p>
      </div>
    );
  }

  return (
    <div className="card table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Stage</th>
            <th>Order</th>
            <th>Title & Prompt</th>
            <th>Format</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {questions.map((q) => (
            <tr key={q._id}>
              <td>
                <span className="badge mono">{q.stage}</span>
              </td>
              <td className="mono">#{q.order}</td>
              <td style={{ maxWidth: 380 }}>
                <div style={{ fontWeight: 600 }}>{q.title || "Untitled Puzzle"}</div>
                <div
                  style={{
                    color: "var(--text-secondary)",
                    fontSize: "0.84rem",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap"
                  }}
                >
                  {q.questionText}
                </div>
              </td>
              <td className="mono" style={{ fontSize: "0.82rem" }}>
                {q.answerType}
              </td>
              <td>
                <span
                  className={`badge ${
                    q.status === "published"
                      ? "badge--completed"
                      : q.status === "draft"
                        ? "badge--warning"
                        : "badge--locked"
                  }`}
                >
                  {q.status}
                </span>
              </td>
              <td>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <Button variant="secondary" size="sm" onClick={() => onEdit(q)}>
                    Edit
                  </Button>
                  {q.status !== "archived" && (
                    <>
                      <Button variant="secondary" size="sm" onClick={() => onTogglePublish(q)}>
                        {q.status === "published" ? "Unpublish" : "Publish"}
                      </Button>
                      <Button variant="danger" size="sm" onClick={() => onArchive(q)}>
                        Archive
                      </Button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
