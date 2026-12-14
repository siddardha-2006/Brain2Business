import { useEffect, useState } from "react";
import { api } from "../../services/api.js";
import { Button } from "../../components/common/Button.jsx";
import { Loader } from "../../components/common/Loader.jsx";
import { Modal } from "../../components/common/Modal.jsx";
import { QuestionForm } from "../../components/admin/QuestionForm.jsx";
import { QuestionTable } from "../../components/admin/QuestionTable.jsx";

export function QuestionsPage() {
  const [questions, setQuestions] = useState([]);
  const [stageFilter, setStageFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchQuestions = async () => {
    try {
      setError("");
      const params = {};
      if (stageFilter) params.stage = stageFilter;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get("/admin/questions", { params });
      setQuestions(data.questions || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load questions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [stageFilter, statusFilter]);

  const handleSaveQuestion = async (payload) => {
    setSaving(true);
    setError("");
    try {
      if (editingQuestion) {
        await api.patch(`/admin/questions/${editingQuestion._id}`, payload);
      } else {
        await api.post("/admin/questions", payload);
      }
      setModalOpen(false);
      setEditingQuestion(null);
      await fetchQuestions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save question.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (q) => {
    try {
      const nextStatus = q.status === "published" ? "draft" : "published";
      await api.patch(`/admin/questions/${q._id}`, { status: nextStatus });
      await fetchQuestions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update question status.");
    }
  };

  const handleArchive = async (q) => {
    try {
      await api.delete(`/admin/questions/${q._id}`);
      await fetchQuestions();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to archive question.");
    }
  };

  if (loading) return <Loader label="Loading questions..." />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: "1.65rem" }}>Question Management</h1>
          <p style={{ margin: "0.25rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            Organize puzzles by stage and order, preview images, and control publishing.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingQuestion(null);
            setModalOpen(true);
          }}
        >
          + Create Question
        </Button>
      </div>

      <div className="card" style={{ display: "flex", gap: "1rem", flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ minWidth: 170 }}>
          <label htmlFor="filter-stage" style={{ display: "block", fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>
            Filter by Stage
          </label>
          <select id="filter-stage" className="select" value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
            <option value="">All Stages</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
            <option value="bonus">Bonus</option>
          </select>
        </div>

        <div style={{ minWidth: 170 }}>
          <label htmlFor="filter-status" style={{ display: "block", fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.25rem" }}>
            Filter by Status
          </label>
          <select id="filter-status" className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <QuestionTable
        questions={questions}
        onEdit={(q) => {
          setEditingQuestion(q);
          setModalOpen(true);
        }}
        onTogglePublish={handleTogglePublish}
        onArchive={handleArchive}
      />

      <Modal
        open={modalOpen}
        title={editingQuestion ? "Edit Question" : "Create Question"}
        onClose={() => setModalOpen(false)}
      >
        <QuestionForm
          initialQuestion={editingQuestion}
          onSubmit={handleSaveQuestion}
          onCancel={() => setModalOpen(false)}
          saving={saving}
        />
      </Modal>
    </div>
  );
}
