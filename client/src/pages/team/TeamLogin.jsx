import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { B2BLogo } from "../../components/branding/B2BLogo.jsx";
import { SimpleAmbientBackdrop } from "../../components/common/SimpleAmbientBackdrop.jsx";
import { Button } from "../../components/common/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { api } from "../../services/api.js";
import { STAGE_LIST } from "../../utils/stageMeta.js";

export function resolveActiveStage(stageStatus = {}) {
  return (
    STAGE_LIST.find((s) => stageStatus[s] === "available") ||
    [...STAGE_LIST].reverse().find((s) => stageStatus[s] === "completed") ||
    "easy"
  );
}

export function TeamLogin() {
  const { account, loginTeam } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [redirectStage, setRedirectStage] = useState(null);

  useEffect(() => {
    if (account?.role !== "team") return;
    let active = true;
    api
      .get("/team/progress")
      .then(({ data }) => {
        if (active) {
          setRedirectStage(resolveActiveStage(data.progress?.stageStatus));
        }
      })
      .catch(() => {
        if (active) setRedirectStage("easy");
      });
    return () => {
      active = false;
    };
  }, [account?.role]);

  if (account?.role === "team" && redirectStage) {
    return <Navigate to={`/team/stage/${redirectStage}`} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await loginTeam(username, password);
      const { data } = await api.get("/team/progress");
      const targetStage = resolveActiveStage(data.progress?.stageStatus);
      navigate(`/team/stage/${targetStage}`, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Invalid username or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="arena-shell" style={{ display: "grid", placeItems: "center", padding: "1.5rem" }}>
      <SimpleAmbientBackdrop variant="auth" />
      <div className="card card--stage" style={{ width: "100%", maxWidth: 430 }}>
        <div style={{ marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <B2BLogo variant="full" size="sm" />
          <Link to="/" style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
            ← Home
          </Link>
        </div>

        <h1 style={{ fontSize: "1.45rem", marginBottom: "0.35rem" }}>Team Login</h1>
        <p style={{ margin: "0 0 1.35rem", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
          Enter your team credentials to jump straight into your active 9-piece puzzle stage.
        </p>

        {error && (
          <div className="alert alert--error" style={{ marginBottom: "1rem" }} role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="team-username-login">Team Username</label>
            <input
              id="team-username-login"
              className="input mono"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="team-password-login">Password</label>
            <input
              id="team-password-login"
              type="password"
              className="input"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" disabled={submitting} style={{ width: "100%", marginTop: "0.5rem" }}>
            {submitting ? "Entering Stage..." : "Enter Puzzle Stage"}
          </Button>
        </form>
      </div>
    </div>
  );
}
