import { Button } from "../common/Button.jsx";
import { SafeImage } from "../common/SafeImage.jsx";
import { formatDurationMs } from "../../utils/formatDuration.js";

export function TeamTable({
  teams,
  onEdit,
  onToggleActive,
  onResetPassword,
  onInspectProgress,
  onManageStageAccess
}) {
  if (!teams.length) {
    return (
      <div className="card">
        <p style={{ margin: 0, color: "var(--text-secondary)" }}>
          No teams registered yet. Create the first team to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="card table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Team</th>
            <th>Room</th>
            <th>Username</th>
            <th>Members</th>
            <th>Progress</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {teams.map((team) => (
            <tr key={team._id}>
              <td>
                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                  {team.logoUrl ? (
                    <SafeImage
                      src={team.logoUrl}
                      alt={team.name}
                      fallbackText={team.name.slice(0, 2).toUpperCase()}
                      style={{ width: 34, height: 34, borderRadius: 8, objectFit: "cover" }}
                    />
                  ) : (
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 8,
                        display: "grid",
                        placeItems: "center",
                        background: "rgba(34,211,238,0.14)",
                        fontSize: "0.78rem",
                        fontWeight: 700
                      }}
                    >
                      {team.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <strong>{team.name}</strong>
                </div>
              </td>
              <td>
                {team.roomId?.name ? (
                  <span className="badge badge--available">
                    {team.roomId.name} ({team.roomId.code})
                  </span>
                ) : (
                  <span style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>Unassigned</span>
                )}
              </td>
              <td className="mono">{team.username}</td>
              <td style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                {(team.members || []).join(", ")}
              </td>
              <td style={{ fontSize: "0.82rem" }}>
                {team.progress ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.18rem" }}>
                    <span>
                      <strong className="mono">{team.progress.totalScore}</strong> Coins · Done:{" "}
                      <strong className="mono">{team.progress.completedQuestionCount}</strong>
                    </span>
                    <span style={{ color: "var(--text-secondary)", fontSize: "0.76rem" }}>
                      Wrong:{" "}
                      <strong className="mono" style={{ color: (team.progress.totalWrongAttempts || 0) > 0 ? "#fb7185" : "#34d399" }}>
                        {team.progress.totalWrongAttempts ?? 0}
                      </strong>{" "}
                      · Time:{" "}
                      <strong className="mono">
                        {team.progress.totalSolveTimeMs > 0
                          ? formatDurationMs(team.progress.totalSolveTimeMs)
                          : "—"}
                      </strong>
                    </span>
                  </div>
                ) : (
                  <span style={{ color: "var(--text-muted)" }}>Not started</span>
                )}
              </td>
              <td>
                <div style={{ display: "flex", gap: "0.35rem", flexWrap: "wrap", alignItems: "center" }}>
                  <span className={`badge ${team.isActive ? "badge--completed" : "badge--locked"}`}>
                    {team.isActive ? "Active" : "Inactive"}
                  </span>
                  {(team.progress?.testingAccess?.bypassEventWait ||
                    (team.progress?.testingAccess?.unlockedStages?.length || 0) > 0) && (
                    <span className="badge badge--available" title="Testing round access granted">
                      Test Mode
                    </span>
                  )}
                </div>
              </td>
              <td>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <Button variant="secondary" size="sm" onClick={() => onEdit(team)}>
                    Edit
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => onInspectProgress(team)}>
                    Team Info
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => onManageStageAccess(team)}>
                    Round Access
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => onResetPassword(team)}>
                    Reset PW
                  </Button>
                  <Button
                    variant={team.isActive ? "danger" : "secondary"}
                    size="sm"
                    onClick={() => onToggleActive(team)}
                  >
                    {team.isActive ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
