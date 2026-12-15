import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { api } from "../../services/api.js";
import { Loader } from "../../components/common/Loader.jsx";
import { Button } from "../../components/common/Button.jsx";
import { Modal } from "../../components/common/Modal.jsx";
import { LeaderboardTable } from "../../components/admin/LeaderboardTable.jsx";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";
import { useEventCountdown } from "../../hooks/useEventCountdown.js";

const DURATION_PRESETS = [
  { label: "30m", minutes: 30 },
  { label: "1h", minutes: 60 },
  { label: "1h 30m", minutes: 90 },
  { label: "2h", minutes: 120 },
  { label: "2h 30m", minutes: 150 },
  { label: "3h", minutes: 180 }
];

export function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [toggling, setToggling] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetSecret, setResetSecret] = useState("");
  const [resetEventName, setResetEventName] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetting, setResetting] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [startHours, setStartHours] = useState(2);
  const [startMins, setStartMins] = useState(30);
  const [starting, setStarting] = useState(false);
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

  const countdown = useEventCountdown(overview?.eventSettings, loadOverview);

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

  const openResetModal = () => {
    setResetSecret("");
    setResetEventName(overview?.eventSettings?.eventName || "Brain to Business");
    setResetError("");
    setResetOpen(true);
  };

  const openStartModal = () => {
    const mins = overview?.eventSettings?.durationMinutes || 150;
    setStartHours(Math.floor(mins / 60));
    setStartMins(mins % 60);
    setError("");
    setStartOpen(true);
  };

  const handleStartEvent = async (e) => {
    e.preventDefault();
    const totalMinutes = Math.max(1, (Number(startHours) || 0) * 60 + (Number(startMins) || 0));
    setStarting(true);
    setError("");
    try {
      const { data } = await api.post("/admin/start-event", { durationMinutes: totalMinutes });
      setStartOpen(false);
      setNotice(data.message || `Event started (${totalMinutes} mins).`);
      await loadOverview();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to start event.");
    } finally {
      setStarting(false);
    }
  };

  const handleResetEvent = async (e) => {
    e.preventDefault();
    setResetError("");
    setResetting(true);
    try {
      const payload = { secretKey: resetSecret };
      if (resetEventName.trim()) {
        payload.eventName = resetEventName.trim();
      }
      const { data } = await api.post("/admin/reset-event", payload);
      setResetOpen(false);
      setResetSecret("");
      setNotice(
        `${data.message} (${data.teamsReset} teams reset, ${data.submissionsCleared} submissions cleared.)`
      );
      await loadOverview();
    } catch (err) {
      setResetError(err.response?.data?.message || "Failed to reset event.");
    } finally {
      setResetting(false);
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
            {!overview.eventSettings.hasStarted ? (
              <>
                <span className="badge badge--warning">Waiting to Start</span>
                <Button variant="primary" size="sm" onClick={openStartModal}>
                  Start Event
                </Button>
              </>
            ) : !overview.eventSettings.isCompleted ? (
              <span className="badge badge--available mono">
                Live · Ends in {countdown.formatted}
              </span>
            ) : null}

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
            <Button variant="danger" size="sm" onClick={openResetModal}>
              Reset Event
            </Button>
          </div>
        )}
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {notice && (
        <div className="alert alert--success" role="status">
          {notice}
        </div>
      )}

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

      <Modal
        open={startOpen}
        title="Start Event & Set Duration"
        onClose={() => !starting && setStartOpen(false)}
      >
        <form onSubmit={handleStartEvent}>
          <p style={{ marginTop: 0, color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            Starting the event unlocks Stage 1 (Easy) for all waiting teams and begins the live auto-completion
            countdown.
          </p>

          <div style={{ display: "flex", gap: "0.45rem", flexWrap: "wrap", marginBottom: "1rem" }}>
            {DURATION_PRESETS.map((preset) => {
              const active = Number(startHours) * 60 + Number(startMins) === preset.minutes;
              return (
                <Button
                  key={preset.minutes}
                  type="button"
                  size="sm"
                  variant={active ? "primary" : "secondary"}
                  onClick={() => {
                    setStartHours(Math.floor(preset.minutes / 60));
                    setStartMins(preset.minutes % 60);
                  }}
                >
                  {preset.label}
                </Button>
              );
            })}
          </div>

          <div className="grid grid--2" style={{ gap: "0.85rem", marginBottom: "1rem" }}>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="start-hours">Hours</label>
              <input
                id="start-hours"
                type="number"
                min={0}
                max={24}
                className="input mono"
                value={startHours}
                onChange={(e) => setStartHours(e.target.value)}
                required
              />
            </div>
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="start-mins">Minutes</label>
              <input
                id="start-mins"
                type="number"
                min={0}
                max={59}
                className="input mono"
                value={startMins}
                onChange={(e) => setStartMins(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ marginBottom: "1.1rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
            Total duration:{" "}
            <strong className="mono" style={{ color: "var(--accent-primary)" }}>
              {Math.max(1, (Number(startHours) || 0) * 60 + (Number(startMins) || 0))} minutes
            </strong>{" "}
            before event auto-completes.
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <Button variant="secondary" onClick={() => setStartOpen(false)} disabled={starting}>
              Cancel
            </Button>
            <Button type="submit" disabled={starting}>
              {starting ? "Starting Event..." : "Launch Event Now"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={resetOpen}
        title="Reset Event & All Teams Progress"
        onClose={() => !resetting && setResetOpen(false)}
      >
        <form onSubmit={handleResetEvent}>
          <div className="alert alert--error" style={{ marginBottom: "1rem" }}>
            This permanently clears all team submissions, Coin scores, wrong attempts, and level solve times,
            unlocks Stage 1 (Easy) from the beginning for every team, and starts a fresh active event.
          </div>

          {resetError && (
            <div className="alert alert--error" style={{ marginBottom: "1rem" }} role="alert">
              {resetError}
            </div>
          )}

          <div className="field">
            <label htmlFor="reset-event-name">New Event Name (optional)</label>
            <input
              id="reset-event-name"
              className="input"
              value={resetEventName}
              onChange={(e) => setResetEventName(e.target.value)}
              placeholder="Brain to Business"
            />
          </div>

          <div className="field">
            <label htmlFor="reset-event-secret">Event Reset Secret Key</label>
            <input
              id="reset-event-secret"
              type="password"
              className="input mono"
              autoComplete="off"
              value={resetSecret}
              onChange={(e) => setResetSecret(e.target.value)}
              placeholder="Enter secret key to confirm reset"
              required
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <Button variant="secondary" onClick={() => setResetOpen(false)} disabled={resetting}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={resetting}>
              {resetting ? "Resetting Event..." : "Confirm & Start New Event"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
