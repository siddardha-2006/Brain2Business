import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { api } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { RoomAdminBackdrop } from "../../components/common/RoomAdminBackdrop.jsx";
import { Loader } from "../../components/common/Loader.jsx";
import { SafeImage } from "../../components/common/SafeImage.jsx";
import { LeaderboardTable } from "../../components/admin/LeaderboardTable.jsx";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const STAGE_LABELS = {
  easy: "Easy Stage",
  medium: "Medium Stage",
  hard: "Hard Stage",
  bonus: "Bonus Stage",
  completed: "Conquered"
};

const AVATAR_GRADIENTS = [
  "linear-gradient(135deg, #ec4899, #8b5cf6)",
  "linear-gradient(135deg, #06b6d4, #6366f1)",
  "linear-gradient(135deg, #f59e0b, #ef4444)",
  "linear-gradient(135deg, #10b981, #06b6d4)",
  "linear-gradient(135deg, #a855f7, #ec4899)",
  "linear-gradient(135deg, #3b82f6, #2dd4bf)"
];

function getProgressTheme(pct) {
  if (pct >= 100) {
    return {
      color: "#34d399",
      gradient: "linear-gradient(90deg, #10b981, #34d399, #6ee7b7)",
      glow: "rgba(52, 211, 153, 0.52)",
      borderTint: "rgba(52, 211, 153, 0.45)",
      label: "Completed"
    };
  }
  if (pct >= 65) {
    return {
      color: "#22d3ee",
      gradient: "linear-gradient(90deg, #06b6d4, #22d3ee, #67e8f9)",
      glow: "rgba(34, 211, 238, 0.5)",
      borderTint: "rgba(34, 211, 238, 0.42)",
      label: "Strong Pace"
    };
  }
  if (pct >= 30) {
    return {
      color: "#e879f9",
      gradient: "linear-gradient(90deg, #a855f7, #e879f9, #f472b6)",
      glow: "rgba(232, 121, 249, 0.48)",
      borderTint: "rgba(232, 121, 249, 0.4)",
      label: "In Progress"
    };
  }
  if (pct > 0) {
    return {
      color: "#fbbf24",
      gradient: "linear-gradient(90deg, #f97316, #fbbf24, #fde047)",
      glow: "rgba(251, 191, 36, 0.45)",
      borderTint: "rgba(251, 191, 36, 0.38)",
      label: "Started"
    };
  }
  return {
    color: "#cbd5e1",
    gradient: "linear-gradient(90deg, #475569, #64748b)",
    glow: "rgba(148, 163, 184, 0.25)",
    borderTint: "rgba(192, 132, 252, 0.24)",
    label: "Waiting"
  };
}

export function RoomAdminDashboard() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const shellRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeView, setActiveView] = useState("teams"); // "teams" | "leaderboard"

  const loadBoard = useCallback(async () => {
    try {
      setError("");
      const res = await api.get("/room-admin/board");
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load room board.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBoard();
    const timer = setInterval(loadBoard, 10000);
    return () => clearInterval(timer);
  }, [loadBoard]);

  useGSAP(
    () => {
      if (reducedMotion || loading) return;
      gsap.from(".ra-reveal", {
        opacity: 0,
        y: 16,
        stagger: 0.05,
        duration: 0.42,
        ease: "power3.out",
        clearProps: "transform"
      });
    },
    { scope: shellRef, dependencies: [loading, activeView, reducedMotion] }
  );

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="arena-shell ra-shell" data-stage-theme="room-admin">
        <RoomAdminBackdrop />
        <div className="ra-container" style={{ minHeight: "80vh", display: "grid", placeItems: "center" }}>
          <Loader label="Loading Room Arena..." />
        </div>
      </div>
    );
  }

  const room = data?.board?.room;
  const roomCode = room?.code || "RM";
  const teams = data?.board?.teams || [];
  const totalPublished = data?.board?.totalPublishedQuestions || 0;
  const leaderboardUnlocked = Boolean(data?.leaderboardUnlocked);
  const roomLeaderboard = data?.roomLeaderboard || [];

  return (
    <div ref={shellRef} className="arena-shell ra-shell" data-stage-theme="room-admin">
      <RoomAdminBackdrop />

      <div className="ra-container">
        {/* Floating minimal top strip — no navbar */}
        <div className="ra-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.95rem" }}>
            <div className="ra-cube-badge-scene" title={`Room ${roomCode}`}>
              <div className="ra-cube-badge">
                <span className="ra-cube-badge__face ra-cube-badge__face--front">{roomCode}</span>
                <span className="ra-cube-badge__face ra-cube-badge__face--back">{roomCode}</span>
                <span className="ra-cube-badge__face ra-cube-badge__face--right">{roomCode}</span>
                <span className="ra-cube-badge__face ra-cube-badge__face--left">{roomCode}</span>
                <span className="ra-cube-badge__face ra-cube-badge__face--top">ROOM</span>
                <span className="ra-cube-badge__face ra-cube-badge__face--bottom">{roomCode}</span>
              </div>
            </div>

            <div>
              <h1 className="ra-room-title">
                {room ? room.name : "Room Arena"}{" "}
                <span className="mono ra-room-code">({roomCode})</span>
              </h1>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                <span className="ra-live-dot" />
                <span>{teams.length} Teams Live</span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.65rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="ra-action-pill ra-action-pill--primary"
              onClick={() => setActiveView((v) => (v === "teams" ? "leaderboard" : "teams"))}
            >
              {activeView === "teams" ? "Leaderboard" : "← Team Cards"}
            </button>
            <button
              type="button"
              className="ra-action-pill"
              onClick={handleLogout}
            >
              Sign Out
            </button>
          </div>
        </div>

        {error && <div className="alert alert--error">{error}</div>}

        {activeView === "teams" ? (
          teams.length === 0 ? (
            <div className="ra-glass-panel ra-reveal" style={{ padding: "2rem", textAlign: "center" }}>
              <p style={{ margin: 0, color: "var(--text-secondary)" }}>
                No teams assigned to {room?.name || "this room"} yet.
              </p>
            </div>
          ) : (
            <div className="ra-team-grid">
              {teams.map((team, idx) => {
                const pct =
                  totalPublished > 0
                    ? Math.round((team.completedQuestionsCount / totalPublished) * 100)
                    : 0;
                const theme = getProgressTheme(pct);
                const stageText = STAGE_LABELS[team.currentStage] || team.currentStage;
                const avatarBg = AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length];

                return (
                  <article
                    key={team.teamId}
                    className="ra-team-card ra-reveal"
                    style={{
                      borderColor: theme.borderTint,
                      boxShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 18px 40px rgba(9, 4, 24, 0.55), 0 0 24px ${theme.glow.replace("0.5", "0.14")}`
                    }}
                  >
                    <div className="ra-team-card__profile">
                      <div className="ra-team-card__avatar" style={{ background: avatarBg }}>
                        {team.logoUrl ? (
                          <SafeImage
                            src={team.logoUrl}
                            alt={team.name}
                            fallbackText={team.name.slice(0, 2).toUpperCase()}
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                          />
                        ) : (
                          team.name.slice(0, 2).toUpperCase()
                        )}
                      </div>

                      <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.35rem" }}>
                        <h2 className="ra-team-card__name" title={team.name}>
                          {team.name}
                        </h2>
                        <p className="ra-team-card__members">
                          {(team.members || []).length ? team.members.join(", ") : `@${team.username}`}
                        </p>
                        <span
                          className="badge"
                          style={{
                            fontSize: "0.68rem",
                            padding: "0.16rem 0.52rem",
                            color: theme.color,
                            borderColor: theme.borderTint,
                            background: "rgba(255, 255, 255, 0.06)"
                          }}
                        >
                          {stageText}
                        </span>
                      </div>
                    </div>

                    <div className="ra-team-card__progress">
                      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
                        <span style={{ fontSize: "0.72rem", color: theme.color, fontWeight: 600 }}>
                          {theme.label}
                        </span>
                        <span
                          className="mono"
                          style={{ fontSize: "0.98rem", fontWeight: 700, color: theme.color }}
                        >
                          {pct}%
                        </span>
                      </div>

                      <div className="ra-progress-track">
                        <div
                          className="ra-progress-fill"
                          style={{
                            width: `${pct}%`,
                            background: theme.gradient,
                            boxShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.5), 0 0 14px ${theme.glow}`
                          }}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : (
          <section className="ra-reveal" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {leaderboardUnlocked ? (
              <LeaderboardTable rows={roomLeaderboard} />
            ) : (
              <div className="ra-glass-panel ra-vault-card">
                <div className="ra-vault-prism" aria-hidden="true">
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#f5d0fe" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </div>
                <h2 style={{ fontSize: "1.2rem", margin: 0 }}>Room Leaderboard Unlocks After Event Completion</h2>
                <p style={{ margin: 0, maxWidth: 500, fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                  Once the Main Event Admin marks the event completed, ranked standings and Coins for{" "}
                  <strong>{room?.name || "this room"}</strong> will appear here.
                </p>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
