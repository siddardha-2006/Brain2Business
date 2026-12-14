const STAGES = ["easy", "medium", "hard", "bonus"];

export function RoomProgressBoard({ board, showCoins = false }) {
  if (!board) return null;

  const { room, stageQuestionTotals = {}, totalPublishedQuestions = 0, teams = [] } = board;

  const avgCompletion =
    teams.length > 0 && totalPublishedQuestions > 0
      ? Math.round(
          (teams.reduce((sum, t) => sum + (t.completedQuestionsCount || 0), 0) /
            (teams.length * totalPublishedQuestions)) *
            100
        )
      : 0;

  if (!teams.length) {
    return (
      <div className="ra-glass-panel" style={{ padding: "1.5rem" }}>
        <p style={{ margin: 0, color: "var(--text-secondary)" }}>
          No teams assigned to {room?.name || "this room"} yet.
        </p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.15rem" }}>
      <div className="ra-kpi-grid">
        <div className="ra-stat-card">
          <div style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-muted)" }}>
            Assigned Room
          </div>
          <div style={{ fontSize: "1.4rem", fontWeight: 700, marginTop: "0.35rem" }}>
            {room.name}{" "}
            <span className="mono" style={{ fontSize: "0.95rem", color: "var(--accent-primary)" }}>
              ({room.code})
            </span>
          </div>
          <div style={{ marginTop: "0.35rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            Live room tracking active
          </div>
        </div>

        <div className="ra-stat-card">
          <div style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-muted)" }}>
            Room Roster
          </div>
          <div className="mono" style={{ fontSize: "1.65rem", fontWeight: 700, marginTop: "0.3rem" }}>
            {teams.length} <span style={{ fontSize: "1rem", color: "var(--text-muted)" }}>/ {room.capacity}</span>
          </div>
          <div style={{ marginTop: "0.35rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            Active competing teams
          </div>
        </div>

        <div className="ra-stat-card">
          <div style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-muted)" }}>
            All Stages Cleared
          </div>
          <div className="mono" style={{ fontSize: "1.65rem", fontWeight: 700, marginTop: "0.3rem", color: "#34d399" }}>
            {teams.filter((t) => t.stageStatus?.bonus === "completed").length}
          </div>
          <div style={{ marginTop: "0.35rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
            of {teams.length} teams conquered
          </div>
        </div>

        <div className="ra-stat-card">
          <div style={{ fontSize: "0.78rem", textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-muted)" }}>
            Room Avg Completion
          </div>
          <div className="mono" style={{ fontSize: "1.65rem", fontWeight: 700, marginTop: "0.3rem", color: "var(--accent-primary)" }}>
            {avgCompletion}%
          </div>
          <div className="ra-progress-track" style={{ marginTop: "0.45rem" }}>
            <div
              className={`ra-progress-fill ${avgCompletion === 100 ? "ra-progress-fill--done" : ""}`}
              style={{ width: `${avgCompletion}%` }}
            />
          </div>
        </div>
      </div>

      <div className="ra-glass-panel table-wrap" style={{ padding: "0.35rem 0.75rem" }}>
        <table className="table">
          <thead>
            <tr>
              <th>Team</th>
              {STAGES.map((st) => (
                <th key={st} style={{ textTransform: "capitalize" }}>
                  {st} ({stageQuestionTotals[st] || 0})
                </th>
              ))}
              <th>Overall Progress</th>
              {showCoins && <th>Coins</th>}
            </tr>
          </thead>
          <tbody>
            {teams.map((team) => {
              const pct =
                totalPublishedQuestions > 0
                  ? Math.round((team.completedQuestionsCount / totalPublishedQuestions) * 100)
                  : 0;
              return (
                <tr key={team.teamId}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.7rem" }}>
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 10,
                          display: "grid",
                          placeItems: "center",
                          background: "linear-gradient(145deg, rgba(56, 189, 248, 0.28), rgba(99, 102, 241, 0.24))",
                          border: "1px solid rgba(125, 211, 252, 0.35)",
                          fontSize: "0.78rem",
                          fontWeight: 700,
                          flexShrink: 0
                        }}
                      >
                        {team.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <strong>{team.name}</strong>
                        <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                          {(team.members || []).join(", ")}
                        </div>
                      </div>
                    </div>
                  </td>
                  {STAGES.map((st) => {
                    const status = team.stageStatus?.[st] || "locked";
                    const done = team.stageSolved?.[st] || 0;
                    const total = stageQuestionTotals[st] || 0;
                    return (
                      <td key={st}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.28rem" }}>
                          <span
                            className={`badge ${
                              status === "completed"
                                ? "badge--completed"
                                : status === "available"
                                  ? "badge--available"
                                  : "badge--locked"
                            }`}
                            style={{ width: "fit-content", textTransform: "capitalize" }}
                          >
                            {status}
                          </span>
                          <span className="mono" style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                            {done}/{total}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                  <td style={{ minWidth: 180 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", marginBottom: "0.35rem" }}>
                      <span className="mono">
                        {team.completedQuestionsCount}/{totalPublishedQuestions}
                      </span>
                      <span className="mono" style={{ color: pct === 100 ? "#34d399" : "var(--text-primary)", fontWeight: 600 }}>
                        {pct}%
                      </span>
                    </div>
                    <div className="ra-progress-track">
                      <div
                        className={`ra-progress-fill ${pct === 100 ? "ra-progress-fill--done" : ""}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </td>
                  {showCoins && (
                    <td className="mono" style={{ fontWeight: 700, color: "var(--accent-primary)" }}>
                      {team.totalScore ?? 0}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
