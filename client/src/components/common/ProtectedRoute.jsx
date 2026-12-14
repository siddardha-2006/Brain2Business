import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { getLoginPathForRole, isRoleAllowedInTarget } from "../../config/appTarget.js";
import { Button } from "./Button.jsx";
import { Loader } from "./Loader.jsx";

export function ProtectedRoute({ role, children }) {
  const { account, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="arena-shell">
        <Loader label="Verifying session..." />
      </div>
    );
  }

  if (!account) {
    return <Navigate to={getLoginPathForRole(role)} replace />;
  }

  if (role && account.role !== role) {
    if (isRoleAllowedInTarget(account.role)) {
      const fallback =
        account.role === "admin"
          ? "/admin"
          : account.role === "room_admin"
          ? "/room-admin"
          : "/team/dashboard";
      return <Navigate to={fallback} replace />;
    }

    return (
      <div className="arena-shell" style={{ display: "grid", placeItems: "center", padding: "1.5rem" }}>
        <div className="card" style={{ maxWidth: 440, width: "100%", textAlign: "center" }}>
          <h2 style={{ fontSize: "1.3rem", marginBottom: "0.5rem" }}>Different Portal Session Active</h2>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: "1.25rem" }}>
            You are currently signed in as <strong>{account.username}</strong> ({account.role}), which belongs to a
            separate deployment portal.
          </p>
          <Button onClick={logout}>Sign Out &amp; Switch Account</Button>
        </div>
      </div>
    );
  }

  return children;
}
