import { useEffect, useState } from "react";
import { api } from "../../services/api.js";
import { Loader } from "../../components/common/Loader.jsx";
import { Button } from "../../components/common/Button.jsx";
import { RoomProgressBoard } from "../../components/admin/RoomProgressBoard.jsx";

export function RoomProgressPage() {
  const [rooms, setRooms] = useState([]);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRooms = async () => {
    try {
      setError("");
      const { data } = await api.get("/admin/rooms");
      const fetched = data.rooms || [];
      setRooms(fetched);
      if (fetched.length && !selectedRoomId) {
        setSelectedRoomId(fetched[0]._id);
      } else if (!fetched.length) {
        setLoading(false);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load rooms.");
      setLoading(false);
    }
  };

  const loadBoard = async (roomId) => {
    if (!roomId) return;
    try {
      setError("");
      const { data } = await api.get(`/admin/rooms/${roomId}/progress`);
      setBoard(data.board);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load room progress.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRooms();
  }, []);

  useEffect(() => {
    if (selectedRoomId) {
      loadBoard(selectedRoomId);
    }
  }, [selectedRoomId]);

  if (loading) return <Loader label="Loading room progress board..." />;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: "1.65rem" }}>Room Progress Board</h1>
          <p style={{ margin: "0.25rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            Live stage-by-stage completion and Coins for each room.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
          <select
            className="input"
            aria-label="Select room"
            value={selectedRoomId}
            onChange={(e) => setSelectedRoomId(e.target.value)}
            style={{ width: "auto", minWidth: 220 }}
          >
            {rooms.map((room) => (
              <option key={room._id} value={room._id}>
                {room.name} ({room.code}) · {room.teamCount}/{room.capacity} teams
              </option>
            ))}
          </select>

          <Button variant="secondary" size="sm" onClick={() => loadBoard(selectedRoomId)} disabled={!selectedRoomId}>
            Refresh
          </Button>
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      {!rooms.length ? (
        <div className="card">
          <p style={{ margin: 0, color: "var(--text-secondary)" }}>
            Create a room under &ldquo;Rooms &amp; Admins&rdquo; to inspect room-level progress.
          </p>
        </div>
      ) : (
        <RoomProgressBoard board={board} showCoins />
      )}
    </div>
  );
}
