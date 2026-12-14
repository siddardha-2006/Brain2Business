import { STAGE_LIST, STAGE_META } from "../../utils/stageMeta.js";

export function StageProgress({ stageStatus = {}, completedCounts = {}, questionCounts = {} }) {
  const completedStages = STAGE_LIST.filter((s) => stageStatus[s] === "completed").length;
  const pct = Math.round((completedStages / STAGE_LIST.length) * 100);

  return (
    <div className="card">
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", marginBottom: "0.85rem", flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: "1.1rem" }}>Stage Progression</h2>
          <p style={{ margin: "0.2rem 0 0", color: "var(--text-secondary)", fontSize: "0.86rem" }}>
            {completedStages} of {STAGE_LIST.length} stages completed ({pct}%)
          </p>
        </div>
        <span className="badge badge--available mono">{pct}% Complete</span>
      </div>

      <div
        style={{
          height: 10,
          borderRadius: 999,
          background: "rgba(148, 163, 184, 0.14)",
          overflow: "hidden",
          marginBottom: "1rem"
        }}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: "linear-gradient(90deg, #22d3ee, #818cf8, #fbbf24)",
            transition: "width 0.45s ease"
          }}
        />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: "0.65rem" }}>
        {STAGE_LIST.map((key) => {
          const st = stageStatus[key] || "locked";
          const done = completedCounts[key] || 0;
          const total = questionCounts[key] || 0;
          return (
            <div
              key={key}
              style={{
                padding: "0.65rem 0.75rem",
                borderRadius: "10px",
                border: "1px solid var(--border-subtle)",
                background: "rgba(7, 11, 20, 0.55)"
              }}
            >
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{STAGE_META[key].number}</div>
              <div style={{ fontWeight: 600, fontSize: "0.95rem" }}>{STAGE_META[key].label}</div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                {done}/{total} questions · {st}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
