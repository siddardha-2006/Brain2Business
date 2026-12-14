import { NavLink, useNavigate } from "react-router-dom";
import { B2BLogo } from "../branding/B2BLogo.jsx";
import { Button } from "../common/Button.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

export function AdminSidebar() {
  const { account, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/admin/login");
  };

  return (
    <aside className="admin-sidebar">
      <div>
        <NavLink to="/admin" aria-label="B2B Admin Home">
          <B2BLogo variant="full" size="sm" />
        </NavLink>
        <p style={{ margin: "0.75rem 0 0", fontSize: "0.78rem", color: "var(--text-muted)" }}>
          Admin Control Center · <span className="mono">{account?.username}</span>
        </p>
      </div>

      <nav className="admin-nav" aria-label="Admin navigation">
        <NavLink to="/admin" end className="admin-nav__link">
          Dashboard
        </NavLink>
        <NavLink to="/admin/rooms" className="admin-nav__link">
          Rooms &amp; Admins
        </NavLink>
        <NavLink to="/admin/progress" className="admin-nav__link">
          Room Progress
        </NavLink>
        <NavLink to="/admin/teams" className="admin-nav__link">
          Teams
        </NavLink>
        <NavLink to="/admin/questions" className="admin-nav__link">
          Questions
        </NavLink>
        <NavLink to="/admin/leaderboard" className="admin-nav__link">
          Leaderboard
        </NavLink>
      </nav>

      <div style={{ marginTop: "auto" }}>
        <Button variant="secondary" size="sm" onClick={handleLogout} style={{ width: "100%" }}>
          Sign Out
        </Button>
      </div>
    </aside>
  );
}
