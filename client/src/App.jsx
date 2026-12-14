import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { ProtectedRoute } from "./components/common/ProtectedRoute.jsx";
import { Loader } from "./components/common/Loader.jsx";
import {
  getHomePathForTarget,
  HAS_ADMIN_UI,
  HAS_ROOM_ADMIN_UI,
  HAS_TEAM_UI
} from "./config/appTarget.js";

const AdminLayout = lazy(() =>
  import("./layouts/AdminLayout.jsx").then((m) => ({ default: m.AdminLayout }))
);
const TeamLayout = lazy(() =>
  import("./layouts/TeamLayout.jsx").then((m) => ({ default: m.TeamLayout }))
);

const LandingPage = lazy(() =>
  import("./pages/LandingPage.jsx").then((m) => ({ default: m.LandingPage }))
);
const AdminLogin = lazy(() =>
  import("./pages/admin/AdminLogin.jsx").then((m) => ({ default: m.AdminLogin }))
);
const AdminDashboard = lazy(() =>
  import("./pages/admin/AdminDashboard.jsx").then((m) => ({ default: m.AdminDashboard }))
);
const RoomsPage = lazy(() =>
  import("./pages/admin/RoomsPage.jsx").then((m) => ({ default: m.RoomsPage }))
);
const RoomProgressPage = lazy(() =>
  import("./pages/admin/RoomProgressPage.jsx").then((m) => ({ default: m.RoomProgressPage }))
);
const TeamsPage = lazy(() =>
  import("./pages/admin/TeamsPage.jsx").then((m) => ({ default: m.TeamsPage }))
);
const QuestionsPage = lazy(() =>
  import("./pages/admin/QuestionsPage.jsx").then((m) => ({ default: m.QuestionsPage }))
);
const LeaderboardPage = lazy(() =>
  import("./pages/admin/LeaderboardPage.jsx").then((m) => ({ default: m.LeaderboardPage }))
);
const RoomAdminDashboard = lazy(() =>
  import("./pages/roomAdmin/RoomAdminDashboard.jsx").then((m) => ({ default: m.RoomAdminDashboard }))
);

const TeamLogin = lazy(() =>
  import("./pages/team/TeamLogin.jsx").then((m) => ({ default: m.TeamLogin }))
);
const TeamDashboard = lazy(() =>
  import("./pages/team/TeamDashboard.jsx").then((m) => ({ default: m.TeamDashboard }))
);
const EasyStage = lazy(() =>
  import("./pages/team/EasyStage.jsx").then((m) => ({ default: m.EasyStage }))
);
const MediumStage = lazy(() =>
  import("./pages/team/MediumStage.jsx").then((m) => ({ default: m.MediumStage }))
);
const HardStage = lazy(() =>
  import("./pages/team/HardStage.jsx").then((m) => ({ default: m.HardStage }))
);
const BonusStage = lazy(() =>
  import("./pages/team/BonusStage.jsx").then((m) => ({ default: m.BonusStage }))
);
const VictoryLudoPage = lazy(() =>
  import("./pages/team/VictoryLudoPage.jsx").then((m) => ({ default: m.VictoryLudoPage }))
);

function RouteFallback() {
  return (
    <div className="arena-shell" style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
      <Loader label="Loading..." />
    </div>
  );
}

export function App() {
  const defaultHome = getHomePathForTarget();

  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {HAS_TEAM_UI ? (
              <Route path="/" element={<LandingPage />} />
            ) : (
              <Route path="/" element={<Navigate to={defaultHome} replace />} />
            )}

            {/* Shared Admin / Room Admin Login route when enabled */}
            {(HAS_ADMIN_UI || HAS_ROOM_ADMIN_UI) && (
              <>
                <Route path="/admin/login" element={<AdminLogin />} />
                {!HAS_TEAM_UI && <Route path="/login" element={<AdminLogin />} />}
              </>
            )}

            {/* Main Event Admin Routes */}
            {HAS_ADMIN_UI && (
              <Route
                path="/admin"
                element={
                  <ProtectedRoute role="admin">
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="rooms" element={<RoomsPage />} />
                <Route path="progress" element={<RoomProgressPage />} />
                <Route path="teams" element={<TeamsPage />} />
                <Route path="questions" element={<QuestionsPage />} />
                <Route path="leaderboard" element={<LeaderboardPage />} />
              </Route>
            )}

            {/* Room Admin Routes */}
            {HAS_ROOM_ADMIN_UI && (
              <Route
                path="/room-admin"
                element={
                  <ProtectedRoute role="room_admin">
                    <RoomAdminDashboard />
                  </ProtectedRoute>
                }
              />
            )}

            {/* Team / Player Routes */}
            {HAS_TEAM_UI && (
              <>
                <Route path="/team/login" element={<TeamLogin />} />
                <Route
                  path="/team"
                  element={
                    <ProtectedRoute role="team">
                      <TeamLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/team/dashboard" replace />} />
                  <Route path="dashboard" element={<TeamDashboard />} />
                  <Route path="stage/easy" element={<EasyStage />} />
                  <Route path="stage/medium" element={<MediumStage />} />
                  <Route path="stage/hard" element={<HardStage />} />
                  <Route path="stage/bonus" element={<BonusStage />} />
                  <Route path="victory" element={<VictoryLudoPage />} />
                </Route>
              </>
            )}

            <Route path="*" element={<Navigate to={defaultHome} replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
