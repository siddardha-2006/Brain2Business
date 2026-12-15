import { useEffect, useState } from "react";
import { api } from "../../services/api.js";
import { Loader } from "../../components/common/Loader.jsx";
import { Button } from "../../components/common/Button.jsx";
import { LeaderboardTable } from "../../components/admin/LeaderboardTable.jsx";

export function LeaderboardPage() {
  const [rows, setRows] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [isCompleted, setIsCompleted] = useState(false);
  const [togglingCompleted, setTogglingCompleted] = useState(false);
  const [scoringStatus, setScoringStatus] = useState("pending_event_rules");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLeaderboard = async (roomId = selectedRoomId) => {
    try {
      setError("");
      const query = roomId ? `?roomId=${encodeURIComponent(roomId)}` : "";
      const [lbRes, roomsRes] = await Promise.all([
        api.get(`/admin/leaderboard${query}`),
        api.get("/admin/rooms")
      ]);
      setRows(lbRes.data.leaderboard || []);
      setScoringStatus(lbRes.data.scoringStatus || "pending_event_rules");
      setIsCompleted(Boolean(lbRes.data.isCompleted));
      setRooms(roomsRes.data.rooms || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load leaderboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard(selectedRoomId);
  }, [selectedRoomId]);

  const handleToggleCompleted = async () => {
    setTogglingCompleted(true);
    setError("");
    try {
      const { data } = await api.patch("/admin/settings", { isCompleted: !isCompleted });
      setIsCompleted(Boolean(data.settings?.isCompleted));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update event completion status.");
    } finally {
      setTogglingCompleted(false);
    }
  };

  if (loading) return <Loader label="Loading leaderboard..." />;

  const activeRoom = rooms.find((r) => r._id === selectedRoomId);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: "1.65rem" }}>
            {activeRoom ? `${activeRoom.name} (${activeRoom.code}) Top 10 Leaderboard` : "Combined Top 10 Leaderboard"}
          </h1>
          <p style={{ margin: "0.25rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            {activeRoom
              ? `Top 10 standings for ${activeRoom.name}.`
              : "Admin-only Top 10 combined standings across all rooms and teams."}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <select
            className="input"
            aria-label="Filter leaderboard by room"
            value={selectedRoomId}
            onChange={(e) => setSelectedRoomId(e.target.value)}
            style={{ width: "auto", minWidth: 210 }}
          >
            <option value="">All Rooms Combined</option>
            {rooms.map((room) => (
              <option key={room._id} value={room._id}>
                {room.name} ({room.code}) · {room.teamCount} teams
              </option>
            ))}
          </select>

          <span className={`badge ${isCompleted ? "badge--completed" : "badge--warning"}`}>
            {isCompleted ? "Event Completed · Room Leaderboards Unlocked" : "Event Ongoing · Room Leaderboards Locked"}
          </span>

          <Button
            variant={isCompleted ? "secondary" : "primary"}
            size="sm"
            onClick={handleToggleCompleted}
            disabled={togglingCompleted}
          >
            {isCompleted ? "Reopen Event" : "Mark Event Completed"}
          </Button>

          <span className="badge badge--available">
            Ranked by Coins · Wrong Attempts · Level Time
          </span>
          {scoringStatus === "pending_event_rules" && (
            <span className="badge badge--warning">Tie-Breakers Active</span>
          )}
          <Button variant="secondary" size="sm" onClick={() => fetchLeaderboard(selectedRoomId)}>
            Refresh
          </Button>
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <LeaderboardTable rows={rows} />
    </div>
  );
}
