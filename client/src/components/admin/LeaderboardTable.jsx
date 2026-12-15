import { SafeImage } from "../common/SafeImage.jsx";
import { formatDurationMs } from "../../utils/formatDuration.js";

const RANK_AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #f59e0b, #fbbf24)",
  "linear-gradient(135deg, #cbd5e1, #94a3b8)",
  "linear-gradient(135deg, #fb923c, #ea580c)",
  "linear-gradient(135deg, #ec4899, #8b5cf6)",
  "linear-gradient(135deg, #06b6d4, #6366f1)"
];

function getRankTheme(rank) {
  if (rank === 1) {
    return {
      cardClass: "lb-card--gold",
      accent: "#fbbf24",
      badgeText: "#1 Rank · Gold",
      barGradient: "linear-gradient(90deg, #f59e0b, #fbbf24, #fde047)"
    };
  }
  if (rank === 2) {
    return {
      cardClass: "lb-card--silver",
      accent: "#e2e8f0",
      badgeText: "#2 Rank · Silver",
      barGradient: "linear-gradient(90deg, #94a3b8, #e2e8f0, #f8fafc)"
    };
  }
  if (rank === 3) {
    return {
      cardClass: "lb-card--bronze",
      accent: "#fb923c",
      badgeText: "#3 Rank · Bronze",
      barGradient: "linear-gradient(90deg, #ea580c, #fb923c, #fdba74)"
    };
  }
  return {
    cardClass: "",
    accent: "#22d3ee",
    badgeText: `#${rank} Rank`,
    barGradient: "linear-gradient(90deg, #a855f7, #ec4899, #22d3ee)"
  };
}

export function LeaderboardTable({ rows = [] }) {
  const topTen = rows.slice(0, 10);

  if (!topTen.length) {
    return (
      <div className="card" style={{ textAlign: "center", padding: "2rem" }}>
        <p style={{ margin: 0, color: "var(--text-secondary)" }}>
          No teams on the leaderboard yet.
        </p>
      </div>
    );
  }

  return (
    <div className="lb-card-grid">
      {topTen.map((row, idx) => {
        const rank = row.rank || idx + 1;
        const theme = getRankTheme(rank);
        const avatarBg = RANK_AVATAR_GRADIENTS[idx < 3 ? idx : 3 + ((idx - 3) % 2)];

        return (
          <article key={row.teamId} className={`lb-card ${theme.cardClass}`}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.4rem" }}>
              <span
                className="badge mono"
                style={{
                  fontSize: "0.7rem",
                  color: theme.accent,
                  borderColor: `${theme.accent}66`,
                  background: "rgba(255, 255, 255, 0.06)"
                }}
              >
                {theme.badgeText}
              </span>
              {row.roomCode && (
                <span className="badge mono" style={{ fontSize: "0.68rem" }}>
                  {row.roomCode}
                </span>
              )}
            </div>

            <div className="lb-card__profile">
              <div className="lb-card__avatar" style={{ background: avatarBg }}>
                {row.logoUrl ? (
                  <SafeImage
                    src={row.logoUrl}
                    alt={row.name}
                    fallbackText={row.name.slice(0, 2).toUpperCase()}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  row.name.slice(0, 2).toUpperCase()
                )}
              </div>

              <h3 className="lb-card__name" title={row.name}>
                {row.name}
              </h3>
              <p className="lb-card__members">
                {(row.members || []).length ? row.members.join(", ") : "Competing Team"}
              </p>
            </div>

            <div className="lb-card__footer">
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: "0.35rem" }}>
                <span className="mono" style={{ fontSize: "1.12rem", fontWeight: 700, color: theme.accent }}>
                  {row.totalScore} Coins
                </span>
                <span className="mono" style={{ fontSize: "0.72rem", color: "var(--text-secondary)" }}>
                  {row.completedQuestionsCount} Qs
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "0.7rem", color: "var(--text-secondary)" }}>
                <span>
                  Wrong:{" "}
                  <strong className="mono" style={{ color: (row.totalWrongAttempts || 0) > 0 ? "#fb7185" : "#34d399" }}>
                    {row.totalWrongAttempts ?? 0}
                  </strong>
                </span>
                <span>
                  Time:{" "}
                  <strong className="mono">
                    {row.totalSolveTimeMs > 0 ? formatDurationMs(row.totalSolveTimeMs) : "—"}
                  </strong>
                </span>
              </div>
              <div className="lb-card__bar">
                <div style={{ width: "100%", height: "100%", background: theme.barGradient }} />
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
