import { Button } from "../common/Button.jsx";
import { SafeImage } from "../common/SafeImage.jsx";

export function TeamTable({
  teams,
  onEdit,
  onToggleActive,
  onResetPassword,
  onInspectProgress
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
              <td style={{ fontSize: "0.83rem" }}>
                {team.progress ? (
                  <span>
                    Score: <strong className="mono">{team.progress.totalScore}</strong> · Done:{" "}
                    {team.progress.completedQuestionCount}
                  </span>
                ) : (
                  <span style={{ color: "var(--text-muted)" }}>Not started</span>
                )}
              </td>
              <td>
                <span className={`badge ${team.isActive ? "badge--completed" : "badge--locked"}`}>
                  {team.isActive ? "Active" : "Inactive"}
                </span>
              </td>
              <td>
                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <Button variant="secondary" size="sm" onClick={() => onEdit(team)}>
                    Edit
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => onInspectProgress(team)}>
                    Progress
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
