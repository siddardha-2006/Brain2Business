import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { api } from "../../services/api.js";
import { Loader } from "../../components/common/Loader.jsx";
import { Button } from "../../components/common/Button.jsx";
import { LeaderboardTable } from "../../components/admin/LeaderboardTable.jsx";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

export function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toggling, setToggling] = useState(false);
  const gridRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  const loadOverview = async () => {
    try {
      setError("");
      const { data } = await api.get("/admin/overview");
      setOverview(data.overview);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load admin overview.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useGSAP(
    () => {
      if (reducedMotion || !overview) return;
      gsap.from(".stat-card", {
        opacity: 0,
        y: 16,
        stagger: 0.08,
        duration: 0.35,
        ease: "power2.out"
      });
    },
    { scope: gridRef, dependencies: [Boolean(overview), reducedMotion] }
  );

  const toggleEventActive = async () => {
    if (!overview) return;
    setToggling(true);
    try {
      const next = !overview.eventSettings.isActive;
      const { data } = await api.patch("/admin/settings", { isActive: next });
      setOverview((prev) => ({ ...prev, eventSettings: data.settings }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update event status.");
    } finally {
      setToggling(false);
    }
  };

  const toggleEventCompleted = async () => {
    if (!overview) return;
    setToggling(true);
    try {
      const next = !overview.eventSettings.isCompleted;
      const { data } = await api.patch("/admin/settings", { isCompleted: next });
      setOverview((prev) => ({ ...prev, eventSettings: data.settings }));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update completion state.");
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <Loader label="Loading admin overview..." />;

  return (
    <div ref={gridRef} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: "1.65rem" }}>Admin Dashboard</h1>
          <p style={{ margin: "0.25rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            Event operations, stage distribution, and live leaderboard snapshot.
          </p>
        </div>

        {overview && (
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <span className={`badge ${overview.eventSettings.isActive ? "badge--completed" : "badge--warning"}`}>
              Event: {overview.eventSettings.isActive ? "Active" : "Paused"}
            </span>
            <Button variant="secondary" size="sm" onClick={toggleEventActive} disabled={toggling}>
              {overview.eventSettings.isActive ? "Pause Event" : "Activate Event"}
            </Button>
            <span className={`badge ${overview.eventSettings.isCompleted ? "badge--completed" : "badge--available"}`}>
              {overview.eventSettings.isCompleted ? "Completed (Room Leaderboards Live)" : "In Progress"}
            </span>
            <Button
              variant={overview.eventSettings.isCompleted ? "secondary" : "primary"}
              size="sm"
              onClick={toggleEventCompleted}
              disabled={toggling}
            >
              {overview.eventSettings.isCompleted ? "Reopen Event" : "Complete Event"}
            </Button>
          </div>
        )}
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      {overview && (
        <>
          <div className="grid grid--4">
            <div className="card stat-card">
              <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Registered Teams</div>
              <div className="mono" style={{ fontSize: "2rem", fontWeight: 700, marginTop: "0.3rem" }}>
                {overview.totalTeams}
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                {overview.activeTeams} active
              </div>
            </div>

            <div className="card stat-card">
              <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Total Questions</div>
              <div className="mono" style={{ fontSize: "2rem", fontWeight: 700, marginTop: "0.3rem" }}>
                {overview.totalQuestions}
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Published &amp; draft</div>
            </div>

            <div className="card stat-card">
              <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Stage Completions</div>
              <div style={{ fontSize: "0.88rem", marginTop: "0.5rem", display: "grid", gap: "0.2rem" }}>
                <span>Easy: <strong>{overview.stageCompletions.easy}</strong></span>
                <span>Medium: <strong>{overview.stageCompletions.medium}</strong></span>
                <span>Hard: <strong>{overview.stageCompletions.hard}</strong></span>
                <span>Bonus: <strong>{overview.stageCompletions.bonus}</strong></span>
              </div>
            </div>

            <div className="card stat-card">
              <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>Scoring Status</div>
              <div style={{ marginTop: "0.6rem" }}>
                <span className="badge badge--warning">Pending Event Rules</span>
              </div>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "0.55rem" }}>
                Modular scoring &amp; validation ready to finalize.
              </div>
            </div>
          </div>

          <div className="card">
            <h2 style={{ fontSize: "1.1rem", marginBottom: "0.85rem" }}>Questions by Stage</h2>
            <div className="grid grid--4">
              {["easy", "medium", "hard", "bonus"].map((st) => (
                <div
                  key={st}
                  style={{
                    padding: "0.85rem",
                    borderRadius: "12px",
                    border: "1px solid var(--border-subtle)",
                    background: "rgba(7, 11, 20, 0.55)"
                  }}
                >
                  <div className="mono" style={{ textTransform: "uppercase", fontSize: "0.78rem", color: "var(--accent-primary)" }}>
                    {st}
                  </div>
                  <div style={{ marginTop: "0.35rem", fontSize: "0.9rem" }}>
                    Published: <strong>{overview.stageSummary[st]?.published || 0}</strong>
                  </div>
                  <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    Draft: {overview.stageSummary[st]?.draft || 0}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.85rem" }}>
              <h2 style={{ fontSize: "1.15rem" }}>Leaderboard Preview</h2>
              <Link to="/admin/leaderboard" className="btn btn--secondary btn--sm">
                Full Leaderboard
              </Link>
            </div>
            <LeaderboardTable rows={overview.leaderboardPreview} />
          </div>
        </>
      )}
    </div>
  );
}
