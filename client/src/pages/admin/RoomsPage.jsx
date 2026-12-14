import { useEffect, useState } from "react";
import { api } from "../../services/api.js";
import { Button } from "../../components/common/Button.jsx";
import { Loader } from "../../components/common/Loader.jsx";
import { Modal } from "../../components/common/Modal.jsx";

export function RoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [unassignedTeams, setUnassignedTeams] = useState([]);
  const [allTeams, setAllTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Create / Edit Room modal
  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomName, setRoomName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [roomCapacity, setRoomCapacity] = useState(12);
  const [roomActive, setRoomActive] = useState(true);

  // Assign Teams modal
  const [assignModalRoom, setAssignModalRoom] = useState(null);
  const [selectedTeamIds, setSelectedTeamIds] = useState([]);

  // Add / Edit Room Admin modal
  const [adminModalRoom, setAdminModalRoom] = useState(null);
  const [editingRoomAdmin, setEditingRoomAdmin] = useState(null);
  const [raUsername, setRaUsername] = useState("");
  const [raDisplayName, setRaDisplayName] = useState("");
  const [raPassword, setRaPassword] = useState("");
  const [raActive, setRaActive] = useState(true);

  const loadData = async () => {
    try {
      setError("");
      const [roomsRes, teamsRes] = await Promise.all([
        api.get("/admin/rooms"),
        api.get("/admin/teams")
      ]);
      setRooms(roomsRes.data.rooms || []);
      setUnassignedTeams(roomsRes.data.unassignedTeams || []);
      setAllTeams(teamsRes.data.teams || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load rooms.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateRoom = () => {
    setEditingRoom(null);
    setRoomName("");
    setRoomCode("");
    setRoomCapacity(12);
    setRoomActive(true);
    setRoomModalOpen(true);
  };

  const openEditRoom = (room) => {
    setEditingRoom(room);
    setRoomName(room.name);
    setRoomCode(room.code);
    setRoomCapacity(room.capacity || 12);
    setRoomActive(room.isActive ?? true);
    setRoomModalOpen(true);
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: roomName.trim(),
        code: roomCode.trim().toUpperCase(),
        capacity: Number(roomCapacity) || 12,
        isActive: roomActive
      };
      if (editingRoom) {
        await api.patch(`/admin/rooms/${editingRoom._id}`, payload);
      } else {
        await api.post("/admin/rooms", payload);
      }
      setRoomModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save room.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRoom = async (room) => {
    if (!window.confirm(`Delete room "${room.name}"? Teams in it will become unassigned.`)) return;
    try {
      await api.delete(`/admin/rooms/${room._id}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete room.");
    }
  };

  const openAssignTeams = (room) => {
    setAssignModalRoom(room);
    setSelectedTeamIds((room.teams || []).map((t) => t._id));
  };

  const toggleTeamSelection = (teamId) => {
    if (!assignModalRoom) return;
    setSelectedTeamIds((prev) => {
      if (prev.includes(teamId)) {
        return prev.filter((id) => id !== teamId);
      }
      if (prev.length >= (assignModalRoom.capacity || 12)) {
        return prev;
      }
      return [...prev, teamId];
    });
  };

  const handleSaveTeamAssignments = async (e) => {
    e.preventDefault();
    if (!assignModalRoom) return;
    setSaving(true);
    setError("");
    try {
      await api.put(`/admin/rooms/${assignModalRoom._id}/teams`, {
        teamIds: selectedTeamIds
      });
      setAssignModalRoom(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to assign teams.");
    } finally {
      setSaving(false);
    }
  };

  const openAddRoomAdmin = (room) => {
    setAdminModalRoom(room);
    setEditingRoomAdmin(null);
    setRaUsername("");
    setRaDisplayName(`${room.name} Coordinator`);
    setRaPassword("");
    setRaActive(true);
  };

  const openEditRoomAdmin = (room, admin) => {
    setAdminModalRoom(room);
    setEditingRoomAdmin(admin);
    setRaUsername(admin.username);
    setRaDisplayName(admin.displayName || "");
    setRaPassword("");
    setRaActive(admin.isActive ?? true);
  };

  const handleSaveRoomAdmin = async (e) => {
    e.preventDefault();
    if (!adminModalRoom) return;
    setSaving(true);
    setError("");
    try {
      if (editingRoomAdmin) {
        const payload = {
          displayName: raDisplayName.trim(),
          isActive: raActive
        };
        if (raPassword.trim()) payload.password = raPassword;
        await api.patch(`/admin/room-admins/${editingRoomAdmin._id}`, payload);
      } else {
        await api.post(`/admin/rooms/${adminModalRoom._id}/admins`, {
          username: raUsername.trim().toLowerCase(),
          displayName: raDisplayName.trim(),
          password: raPassword,
          isActive: raActive
        });
      }
      setAdminModalRoom(null);
      setEditingRoomAdmin(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save room admin.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRoomAdmin = async (admin) => {
    if (!window.confirm(`Remove room admin "${admin.username}"?`)) return;
    try {
      await api.delete(`/admin/room-admins/${admin._id}`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete room admin.");
    }
  };

  if (loading) return <Loader label="Loading rooms and coordinators..." />;

  const eligibleTeamsForModal = assignModalRoom
    ? allTeams.filter((t) => {
        const teamRoomId = t.roomId?._id || t.roomId || null;
        return !teamRoomId || teamRoomId === assignModalRoom._id;
      })
    : [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <div>
          <h1 style={{ fontSize: "1.65rem" }}>Rooms &amp; Room Admins</h1>
          <p style={{ margin: "0.25rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            Organize 10–12 teams per room and issue dedicated Room Admin credentials (login via <span className="mono">/admin/login</span>).
          </p>
        </div>

        <Button onClick={openCreateRoom}>+ Create Room</Button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      {unassignedTeams.length > 0 && (
        <div className="alert" style={{ background: "rgba(251, 191, 36, 0.12)", borderColor: "rgba(251, 191, 36, 0.35)" }}>
          <strong>{unassignedTeams.length}</strong> unassigned team(s):{" "}
          {unassignedTeams.map((t) => t.name).join(", ")}
        </div>
      )}

      {!rooms.length ? (
        <div className="card">
          <p style={{ margin: 0, color: "var(--text-secondary)" }}>
            No rooms created yet. Create a room (10–12 teams) and assign a Room Admin.
          </p>
        </div>
      ) : (
        <div className="grid grid--2">
          {rooms.map((room) => (
            <div key={room._id} className="card" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem" }}>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <h2 style={{ fontSize: "1.2rem", margin: 0 }}>{room.name}</h2>
                    <span className="badge badge--available mono">{room.code}</span>
                    {!room.isActive && <span className="badge badge--locked">Inactive</span>}
                  </div>
                  <p style={{ margin: "0.25rem 0 0", fontSize: "0.84rem", color: "var(--text-secondary)" }}>
                    Capacity: <strong className="mono">{room.teamCount}/{room.capacity}</strong> teams (recommended 10–12)
                  </p>
                </div>

                <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                  <Button variant="secondary" size="sm" onClick={() => openAssignTeams(room)}>
                    Assign Teams
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => openEditRoom(room)}>
                    Edit
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => handleDeleteRoom(room)}>
                    Delete
                  </Button>
                </div>
              </div>

              <div>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.35rem", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                  Teams in {room.code} ({room.teams?.length || 0})
                </div>
                {room.teams?.length ? (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                    {room.teams.map((t) => (
                      <span key={t._id} className="badge" style={{ background: "rgba(148, 163, 184, 0.14)" }}>
                        {t.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--text-muted)" }}>No teams assigned yet.</p>
                )}
              </div>

              <div style={{ borderTop: "1px solid rgba(148, 163, 184, 0.15)", paddingTop: "0.85rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Room Admins ({room.roomAdmins?.length || 0})
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => openAddRoomAdmin(room)}>
                    + Add Room Admin
                  </Button>
                </div>

                {room.roomAdmins?.length ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                    {room.roomAdmins.map((admin) => (
                      <div
                        key={admin._id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "0.5rem",
                          padding: "0.5rem 0.65rem",
                          borderRadius: 8,
                          background: "rgba(15, 23, 42, 0.45)"
                        }}
                      >
                        <div>
                          <div style={{ fontSize: "0.88rem", fontWeight: 600 }}>
                            {admin.displayName || admin.username}{" "}
                            <span className={`badge ${admin.isActive ? "badge--completed" : "badge--locked"}`}>
                              {admin.isActive ? "Active" : "Disabled"}
                            </span>
                          </div>
                          <div className="mono" style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                            username: {admin.username}
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: "0.35rem" }}>
                          <Button variant="secondary" size="sm" onClick={() => openEditRoomAdmin(room, admin)}>
                            Edit / PW
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => handleDeleteRoomAdmin(admin)}>
                            Remove
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--text-muted)" }}>
                    No room admin assigned yet.
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Room Modal */}
      <Modal
        open={roomModalOpen}
        title={editingRoom ? `Edit Room: ${editingRoom.name}` : "Create New Room"}
        onClose={() => setRoomModalOpen(false)}
      >
        <form onSubmit={handleSaveRoom}>
          <div className="field">
            <label htmlFor="room-name">Room Name</label>
            <input
              id="room-name"
              className="input"
              value={roomName}
              onChange={(e) => setRoomName(e.target.value)}
              placeholder="Room 2"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="room-code">Room Code</label>
            <input
              id="room-code"
              className="input mono"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value)}
              placeholder="R2"
              required
            />
          </div>
          <div className="field">
            <label htmlFor="room-capacity">Team Capacity (1–12, default 12)</label>
            <input
              id="room-capacity"
              type="number"
              min={1}
              max={12}
              className="input mono"
              value={roomCapacity}
              onChange={(e) => setRoomCapacity(Number(e.target.value))}
              required
            />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem", cursor: "pointer" }}>
            <input type="checkbox" checked={roomActive} onChange={(e) => setRoomActive(e.target.checked)} />
            <span>Room active</span>
          </label>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <Button variant="secondary" onClick={() => setRoomModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingRoom ? "Update Room" : "Create Room"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Teams Modal */}
      <Modal
        open={Boolean(assignModalRoom)}
        title={`Assign Teams to ${assignModalRoom?.name || ""} (${selectedTeamIds.length}/${assignModalRoom?.capacity || 12})`}
        onClose={() => setAssignModalRoom(null)}
      >
        <form onSubmit={handleSaveTeamAssignments}>
          <p style={{ marginTop: 0, fontSize: "0.86rem", color: "var(--text-secondary)" }}>
            Select up to {assignModalRoom?.capacity || 12} unassigned or currently assigned teams for this room.
          </p>
          <div style={{ maxHeight: 300, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.45rem", marginBottom: "1rem" }}>
            {eligibleTeamsForModal.length === 0 ? (
              <p style={{ color: "var(--text-muted)", fontSize: "0.86rem" }}>
                No available teams (all teams are assigned to other rooms).
              </p>
            ) : (
              eligibleTeamsForModal.map((team) => {
                const checked = selectedTeamIds.includes(team._id);
                const disabled = !checked && selectedTeamIds.length >= (assignModalRoom?.capacity || 12);
                return (
                  <label
                    key={team._id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "0.5rem 0.65rem",
                      borderRadius: 8,
                      background: checked ? "rgba(34, 211, 238, 0.12)" : "rgba(15, 23, 42, 0.4)",
                      cursor: disabled ? "not-allowed" : "pointer",
                      opacity: disabled ? 0.55 : 1
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={() => toggleTeamSelection(team._id)}
                      />
                      <strong>{team.name}</strong>
                    </span>
                    <span className="mono" style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      {team.username}
                    </span>
                  </label>
                );
              })
            )}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <Button variant="secondary" onClick={() => setAssignModalRoom(null)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Room Roster"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit Room Admin Modal */}
      <Modal
        open={Boolean(adminModalRoom)}
        title={
          editingRoomAdmin
            ? `Update Room Admin: ${editingRoomAdmin.username}`
            : `Add Room Admin for ${adminModalRoom?.name || ""}`
        }
        onClose={() => {
          setAdminModalRoom(null);
          setEditingRoomAdmin(null);
        }}
      >
        <form onSubmit={handleSaveRoomAdmin}>
          {!editingRoomAdmin && (
            <div className="field">
              <label htmlFor="ra-username">Username</label>
              <input
                id="ra-username"
                className="input mono"
                value={raUsername}
                onChange={(e) => setRaUsername(e.target.value)}
                placeholder="room2admin"
                minLength={3}
                required
              />
            </div>
          )}
          <div className="field">
            <label htmlFor="ra-display">Display Name</label>
            <input
              id="ra-display"
              className="input"
              value={raDisplayName}
              onChange={(e) => setRaDisplayName(e.target.value)}
              placeholder="Room 2 Coordinator"
            />
          </div>
          <div className="field">
            <label htmlFor="ra-password">
              {editingRoomAdmin ? "New Password (leave blank to keep current)" : "Password (min 6 chars)"}
            </label>
            <input
              id="ra-password"
              type="password"
              className="input"
              value={raPassword}
              onChange={(e) => setRaPassword(e.target.value)}
              minLength={editingRoomAdmin ? 0 : 6}
              required={!editingRoomAdmin}
            />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem", cursor: "pointer" }}>
            <input type="checkbox" checked={raActive} onChange={(e) => setRaActive(e.target.checked)} />
            <span>Room Admin active</span>
          </label>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <Button
              variant="secondary"
              onClick={() => {
                setAdminModalRoom(null);
                setEditingRoomAdmin(null);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : editingRoomAdmin ? "Update Room Admin" : "Create Room Admin"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
