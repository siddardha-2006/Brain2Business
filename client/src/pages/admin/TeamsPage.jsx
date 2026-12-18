import { useEffect, useState } from "react";
import { api } from "../../services/api.js";
import { Button } from "../../components/common/Button.jsx";
import { Loader } from "../../components/common/Loader.jsx";
import { Modal } from "../../components/common/Modal.jsx";
import { TeamForm } from "../../components/admin/TeamForm.jsx";
import { TeamTable } from "../../components/admin/TeamTable.jsx";
import { formatDurationMs } from "../../utils/formatDuration.js";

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
  const [stageFilter, setStageFilter] = useState("all");
  const [stageAccessTeam, setStageAccessTeam] = useState(null);
  const [selectedTestStages, setSelectedTestStages] = useState([]);
  const [bypassEventWait, setBypassEventWait] = useState(true);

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
      setStageFilter("all");
      const { data } = await api.get(`/admin/teams/${team._id}/progress`);
      setProgressModalData(data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to inspect team progress.");
    }
  };

  const handleOpenStageAccess = (team) => {
    const unlocked = Array.isArray(team.progress?.testingAccess?.unlockedStages)
      ? team.progress.testingAccess.unlockedStages
      : [];
    setStageAccessTeam(team);
    setSelectedTestStages(unlocked);
    setBypassEventWait(
      unlocked.length > 0 ? Boolean(team.progress?.testingAccess?.bypassEventWait ?? true) : true
    );
  };

  const handleToggleTestStage = (stageKey) => {
    setSelectedTestStages((prev) =>
      prev.includes(stageKey) ? prev.filter((item) => item !== stageKey) : [...prev, stageKey]
    );
  };

  const handleSaveStageAccess = async (stagesToSave = selectedTestStages, bypassWait = bypassEventWait) => {
    if (!stageAccessTeam) return;
    setSaving(true);
    setError("");
    try {
      await api.put(`/admin/teams/${stageAccessTeam._id}/stage-access`, {
        stages: stagesToSave,
        bypassEventWait: bypassWait
      });
      setStageAccessTeam(null);
      await fetchTeams();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update round access.");
    } finally {
      setSaving(false);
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
        onManageStageAccess={handleOpenStageAccess}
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
        title={`Team Info: ${progressModalData?.team?.name || ""}`}
        maxWidth={880}
        onClose={() => setProgressModalData(null)}
      >
        {progressModalData && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.15rem" }}>
            {/* Top Summary Metrics */}
            <div className="grid grid--3" style={{ gap: "0.75rem" }}>
              <div className="card" style={{ padding: "0.85rem 1rem" }}>
                <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>Total Coins Earned</div>
                <div className="mono" style={{ fontSize: "1.35rem", fontWeight: 700, color: "#fbbf24", marginTop: "0.2rem" }}>
                  {progressModalData.progress?.totalScore ?? 0} Coins
                </div>
              </div>
              <div className="card" style={{ padding: "0.85rem 1rem" }}>
                <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>Total Wrong Attempts</div>
                <div className="mono" style={{ fontSize: "1.35rem", fontWeight: 700, color: "#fb7185", marginTop: "0.2rem" }}>
                  {progressModalData.totalWrongAttempts ?? 0}
                </div>
              </div>
              <div className="card" style={{ padding: "0.85rem 1rem" }}>
                <div style={{ fontSize: "0.76rem", color: "var(--text-secondary)" }}>Total Level Solve Time</div>
                <div className="mono" style={{ fontSize: "1.35rem", fontWeight: 700, color: "#34d399", marginTop: "0.2rem" }}>
                  {progressModalData.totalSolveTimeMs > 0
                    ? formatDurationMs(progressModalData.totalSolveTimeMs)
                    : "—"}
                </div>
              </div>
            </div>

            {/* Per-Level Solve Time Breakdown */}
            <div>
              <h4 style={{ fontSize: "0.92rem", marginBottom: "0.5rem" }}>Time Taken Per Level</h4>
              <div className="grid grid--4" style={{ gap: "0.65rem" }}>
                {["easy", "medium", "hard", "bonus"].map((st) => {
                  const info = progressModalData.stageTimings?.[st] || {};
                  const status = info.status || progressModalData.progress?.stageStatus?.[st] || "locked";
                  return (
                    <div
                      key={st}
                      style={{
                        padding: "0.7rem 0.85rem",
                        borderRadius: "12px",
                        border: "1px solid var(--border-subtle)",
                        background: "rgba(255, 255, 255, 0.03)",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.25rem"
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.35rem" }}>
                        <strong style={{ textTransform: "capitalize", fontSize: "0.86rem" }}>{st}</strong>
                        <span
                          className={`badge ${
                            status === "completed"
                              ? "badge--completed"
                              : status === "available"
                                ? "badge--available"
                                : "badge--locked"
                          }`}
                          style={{ fontSize: "0.68rem", padding: "0.12rem 0.45rem" }}
                        >
                          {status}
                        </span>
                      </div>
                      <div className="mono" style={{ fontSize: "1rem", fontWeight: 700, color: info.durationMs !== null && info.durationMs !== undefined ? "var(--accent-primary)" : "var(--text-muted)" }}>
                        {info.durationMs !== null && info.durationMs !== undefined
                          ? formatDurationMs(info.durationMs)
                          : status === "available" && info.startedAt
                            ? "Solving..."
                            : "—"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Per-Question Wrong Attempts & Coins */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.55rem" }}>
                <h4 style={{ fontSize: "0.92rem", margin: 0 }}>
                  Per-Question Wrong Attempts &amp; Coins
                </h4>
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap" }}>
                  {["all", "easy", "medium", "hard", "bonus"].map((st) => (
                    <Button
                      key={st}
                      variant={stageFilter === st ? "primary" : "secondary"}
                      size="sm"
                      onClick={() => setStageFilter(st)}
                    >
                      {st === "all" ? "All" : st.charAt(0).toUpperCase() + st.slice(1)}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="table-wrap" style={{ maxHeight: 320, overflowY: "auto", border: "1px solid var(--border-subtle)", borderRadius: 12 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Stage</th>
                      <th>#</th>
                      <th>Question</th>
                      <th>Status</th>
                      <th>Wrong Attempts</th>
                      <th>Coins Earned</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(progressModalData.questionBreakdown || [])
                      .filter((q) => stageFilter === "all" || q.stage === stageFilter)
                      .map((q) => (
                        <tr key={q.questionId}>
                          <td style={{ textTransform: "capitalize" }}>
                            <span className="badge">{q.stage}</span>
                          </td>
                          <td className="mono">{q.order}</td>
                          <td style={{ fontSize: "0.84rem" }}>{q.title}</td>
                          <td>
                            <span className={`badge ${q.isSolved ? "badge--completed" : "badge--locked"}`}>
                              {q.isSolved ? "Correct" : q.isWrongOnly ? "Wrong" : "Unsolved"}
                            </span>
                          </td>
                          <td className="mono" style={{ fontWeight: 700, color: q.wrongAttempts > 0 ? "#fb7185" : "var(--text-secondary)" }}>
                            {q.wrongAttempts}
                          </td>
                          <td className="mono" style={{ fontWeight: 700, color: q.coinsEarned > 0 ? "#34d399" : "var(--text-muted)" }}>
                            {q.coinsEarned}{q.maxCoins > 0 ? ` / ${q.maxCoins}` : ""}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(stageAccessTeam)}
        title={`Testing Round Access: ${stageAccessTeam?.name || ""}`}
        onClose={() => setStageAccessTeam(null)}
      >
        {stageAccessTeam && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
              Grant temporary round access to <strong>{stageAccessTeam.name}</strong> for testing. Other teams
              stay completely unaffected under normal event and sequential lock rules.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.65rem" }}>
              {[
                { key: "easy", label: "Easy (Puzzle 1)" },
                { key: "medium", label: "Medium (Rubik's Cube)" },
                { key: "hard", label: "Hard (Chess)" },
                { key: "bonus", label: "Bonus (Treasure Chests)" }
              ].map((item) => {
                const checked = selectedTestStages.includes(item.key);
                return (
                  <label
                    key={item.key}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.6rem",
                      padding: "0.7rem 0.85rem",
                      borderRadius: "10px",
                      border: `1px solid ${checked ? "rgba(52, 211, 153, 0.5)" : "rgba(148, 163, 184, 0.25)"}`,
                      background: checked ? "rgba(16, 185, 129, 0.12)" : "rgba(15, 23, 42, 0.45)",
                      cursor: "pointer"
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleTestStage(item.key)}
                    />
                    <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>{item.label}</span>
                  </label>
                );
              })}
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.6rem",
                padding: "0.7rem 0.85rem",
                borderRadius: "10px",
                border: "1px solid rgba(56, 189, 248, 0.3)",
                background: "rgba(56, 189, 248, 0.08)",
                cursor: "pointer"
              }}
            >
              <input
                type="checkbox"
                checked={bypassEventWait}
                onChange={(e) => setBypassEventWait(e.target.checked)}
              />
              <span style={{ fontSize: "0.88rem" }}>
                Allow testing even before <strong>Start Event</strong> is clicked
              </span>
            </label>

            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "0.65rem", marginTop: "0.25rem" }}>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={saving}
                  onClick={() => handleSaveStageAccess(["easy", "medium", "hard", "bonus"], true)}
                >
                  Unlock All 4 Rounds
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  disabled={saving}
                  onClick={() => handleSaveStageAccess([], false)}
                >
                  Restore Normal
                </Button>
              </div>

              <div style={{ display: "flex", gap: "0.5rem" }}>
                <Button type="button" variant="secondary" onClick={() => setStageAccessTeam(null)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveStageAccess(selectedTestStages, bypassEventWait)}
                >
                  {saving ? "Saving..." : "Save Access"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
