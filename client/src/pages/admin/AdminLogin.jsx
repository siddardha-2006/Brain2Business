import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { B2BLogo } from "../../components/branding/B2BLogo.jsx";
import { SimpleAmbientBackdrop } from "../../components/common/SimpleAmbientBackdrop.jsx";
import { Button } from "../../components/common/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { APP_TARGET, HAS_ADMIN_UI, HAS_ROOM_ADMIN_UI, HAS_TEAM_UI } from "../../config/appTarget.js";

export function AdminLogin() {
  const { account, loginAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (account?.role === "admin" && HAS_ADMIN_UI) {
    return <Navigate to="/admin" replace />;
  }
  if (account?.role === "room_admin" && HAS_ROOM_ADMIN_UI) {
    return <Navigate to="/room-admin" replace />;
  }

  const isRoomAdminOnly = APP_TARGET === "room_admin";
  const isMainAdminOnly = APP_TARGET === "admin";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const signedIn = await loginAdmin(username, password);
      if (isMainAdminOnly && signedIn?.role !== "admin") {
        await logout();
        setError("Room Coordinator accounts must sign in on the Room Admin Portal URL.");
        return;
      }
      if (isRoomAdminOnly && signedIn?.role !== "room_admin") {
        await logout();
        setError("Main Event Admin accounts must sign in on the Admin Panel URL.");
        return;
      }
      navigate(signedIn?.role === "room_admin" ? "/room-admin" : "/admin", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Invalid username or password.");
    } finally {
      setSubmitting(false);
    }
  };

  const title = isRoomAdminOnly
    ? "Room Coordinator Login"
    : isMainAdminOnly
      ? "Event Admin Login"
      : "Admin & Room Coordinator Login";

  const subtitle = isRoomAdminOnly
    ? "Sign in with your assigned Room Admin credentials to monitor live room progress."
    : isMainAdminOnly
      ? "Sign in with Main Event Admin credentials to manage rooms, teams, questions, and scores."
      : "Sign in with your Event Admin or Room Admin credentials.";

  return (
    <div className="arena-shell" style={{ display: "grid", placeItems: "center", padding: "1.5rem" }}>
      <SimpleAmbientBackdrop variant="admin" />
      <div className="card" style={{ width: "100%", maxWidth: 430 }}>
        <div style={{ marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <B2BLogo variant="full" size="sm" />
          {HAS_TEAM_UI && (
            <Link to="/" style={{ fontSize: "0.84rem", color: "var(--text-secondary)" }}>
              ← Home
            </Link>
          )}
        </div>

        <h1 style={{ fontSize: "1.45rem", marginBottom: "0.35rem" }}>{title}</h1>
        <p style={{ margin: "0 0 1.35rem", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
          {subtitle}
        </p>

        {error && (
          <div className="alert alert--error" style={{ marginBottom: "1rem" }} role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="admin-username">Username</label>
            <input
              id="admin-username"
              className="input mono"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              className="input"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" disabled={submitting} style={{ width: "100%", marginTop: "0.5rem" }}>
            {submitting
              ? "Signing in..."
              : isRoomAdminOnly
                ? "Sign In to Room Portal"
                : "Sign In as Admin"}
          </Button>
        </form>
      </div>
    </div>
  );
}
