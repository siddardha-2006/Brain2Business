export function TeamScore({ totalScore = 0, scoringStatus = "pending_event_rules" }) {
  return (
    <div className="card card--stage" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "0.5rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
        <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.06em" }}>
          Your Team Score
        </span>
        {scoringStatus === "pending_event_rules" && (
          <span className="badge badge--warning">Pending Event Rules</span>
        )}
      </div>
      <div className="mono" style={{ fontSize: "2.2rem", fontWeight: 700, color: "var(--stage-accent)" }}>
        {totalScore}
      </div>
      <p style={{ margin: 0, fontSize: "0.82rem", color: "var(--text-muted)" }}>
        Private to your team only. Final point weights and bonuses activate once organizer rules are finalized.
      </p>
    </div>
  );
}
