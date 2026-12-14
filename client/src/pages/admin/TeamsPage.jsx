import { useEffect, useState } from "react";
import { api } from "../../services/api.js";
import { Button } from "../../components/common/Button.jsx";
import { Loader } from "../../components/common/Loader.jsx";
import { Modal } from "../../components/common/Modal.jsx";
import { TeamForm } from "../../components/admin/TeamForm.jsx";
import { TeamTable } from "../../components/admin/TeamTable.jsx";

export function TeamsPage() {
  const [teams, setTeams] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [saving, setSaving] = useState(false);

  const [resetModalTeam, setResetModalTeam] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [progressModalData, setProgressModalData] = useState(null);

  const fetchTeams = async () => {
    try {
      setError("");
      const [teamsRes, roomsRes] = await Promise.all([
        api.get("/admin/teams"),
        api.get("/admin/rooms")
      ]);
      setTeams(teamsRes.data.teams || []);
      setRooms(roomsRes.data.rooms || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load teams.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, []);

  const handleSaveTeam = async (payload) => {
    setSaving(true);
    setError("");
    try {
      if (editingTeam) {
        await api.patch(`/admin/teams/${editingTeam._id}`, payload);
      } else {
        await api.post("/admin/teams", payload);
      }
      setModalOpen(false);
      setEditingTeam(null);
      await fetchTeams();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save team.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (team) => {
    try {
      if (team.isActive) {
        await api.delete(`/admin/teams/${team._id}`);
      } else {
        await api.patch(`/admin/teams/${team._id}`, { isActive: true });
      }
      await fetchTeams();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update team status.");
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetModalTeam) return;
    setSaving(true);
    try {
      await api.post(`/admin/teams/${resetModalTeam._id}/reset-password`, {
        password: newPassword
      });
      setResetModalTeam(null);
      setNewPassword("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reset password.");
    } finally {
      setSaving(false);
    }
  };

  const handleInspectProgress = async (team) => {
    try {
      const { data } = await api.get(`/admin/teams/${team._id}/progress`);
      setProgressModalData(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to inspect team progress.");
    }
  };

  if (loading) return <Loader label="Loading teams..." />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: "1.65rem" }}>Team Management</h1>
          <p style={{ margin: "0.25rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            Register competing teams, manage credentials, and inspect progress.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingTeam(null);
            setModalOpen(true);
          }}
        >
          + Add Team
        </Button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <TeamTable
        teams={teams}
        onEdit={(team) => {
          setEditingTeam(team);
          setModalOpen(true);
        }}
        onToggleActive={handleToggleActive}
        onResetPassword={(team) => {
          setNewPassword("");
          setResetModalTeam(team);
        }}
        onInspectProgress={handleInspectProgress}
      />

      <Modal
        open={modalOpen}
        title={editingTeam ? `Edit Team: ${editingTeam.name}` : "Add New Team"}
        onClose={() => setModalOpen(false)}
      >
        <TeamForm
          initialTeam={editingTeam}
          rooms={rooms}
          onSubmit={handleSaveTeam}
          onCancel={() => setModalOpen(false)}
          saving={saving}
        />
      </Modal>

      <Modal
        open={Boolean(resetModalTeam)}
        title={`Reset Password: ${resetModalTeam?.name || ""}`}
        onClose={() => setResetModalTeam(null)}
      >
        <form onSubmit={handleResetPassword}>
          <div className="field">
            <label htmlFor="reset-pw-input">New Password (min 6 characters)</label>
            <input
              id="reset-pw-input"
              type="password"
              className="input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={6}
              required
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <Button variant="secondary" onClick={() => setResetModalTeam(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Resetting..." : "Confirm Reset"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(progressModalData)}
        title={`Team Progress: ${progressModalData?.team?.name || ""}`}
        onClose={() => setProgressModalData(null)}
      >
        {progressModalData && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div>
              <strong>Total Coins:</strong>{" "}
              <span className="mono" style={{ fontWeight: 700, color: "#fbbf24" }}>
                {progressModalData.progress?.totalScore ?? 0} Coins
              </span>
            </div>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {["easy", "medium", "hard", "bonus"].map((st) => (
                <span key={st} className="badge">
                  {st}: {progressModalData.progress?.stageStatus?.[st] || "locked"}
                </span>
              ))}
            </div>
            <div>
              <h4 style={{ fontSize: "0.95rem", marginBottom: "0.5rem" }}>
                Recent Submissions ({progressModalData.submissions?.length || 0})
              </h4>
              {progressModalData.submissions?.length ? (
                <div style={{ display: "grid", gap: "0.45rem" }}>
                  {progressModalData.submissions.map((sub) => (
                    <div
                      key={sub._id}
                      style={{
                        padding: "0.6rem 0.75rem",
                        borderRadius: "10px",
                        border: "1px solid var(--border-subtle)",
                        fontSize: "0.84rem"
                      }}
                    >
                      <strong>{sub.questionId?.title || sub.questionId?.stage || "Question"}</strong>:{" "}
                      <span className="mono">
                        {Array.isArray(sub.submittedAnswer)
                          ? sub.submittedAnswer.join(" | ")
                          : String(sub.submittedAnswer)}
                      </span>{" "}
                      <span style={{ color: "var(--text-muted)" }}>
                        ({sub.validationStatus}
                        {sub.awardedScore ? ` · +${sub.awardedScore} Coins` : ""})
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.86rem" }}>
                  No submissions recorded yet.
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
