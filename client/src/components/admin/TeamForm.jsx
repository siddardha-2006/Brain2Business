import { useEffect, useState } from "react";
import { Button } from "../common/Button.jsx";
import { SafeImage } from "../common/SafeImage.jsx";

export function TeamForm({ initialTeam = null, rooms = [], onSubmit, onCancel, saving }) {
  const isEditing = Boolean(initialTeam);
  const [name, setName] = useState("");
  const [membersText, setMembersText] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [roomId, setRoomId] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (initialTeam) {
      setName(initialTeam.name || "");
      setMembersText((initialTeam.members || []).join(", "));
      setLogoUrl(initialTeam.logoUrl || "");
      setUsername(initialTeam.username || "");
      setRoomId(initialTeam.roomId?._id || initialTeam.roomId || "");
      setIsActive(initialTeam.isActive ?? true);
      setPassword("");
    } else {
      setName("");
      setMembersText("");
      setLogoUrl("");
      setUsername("");
      setPassword("");
      setRoomId("");
      setIsActive(true);
    }
  }, [initialTeam]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const members = membersText
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);

    const payload = {
      name: name.trim(),
      members,
      logoUrl: logoUrl.trim(),
      username: username.trim().toLowerCase(),
      roomId: roomId || null,
      isActive
    };

    if (!isEditing) {
      payload.password = password;
    }

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="team-name">Team Name</label>
        <input
          id="team-name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          placeholder="e.g. Neural Sparks"
        />
      </div>

      <div className="field">
        <label htmlFor="team-members">Members (comma-separated)</label>
        <input
          id="team-members"
          className="input"
          value={membersText}
          onChange={(e) => setMembersText(e.target.value)}
          required
          placeholder="e.g. Aarav Mehta, Diya Kapoor"
        />
      </div>

      <div className="field">
        <label htmlFor="team-logo">Team Logo URL (HTTPS or Google Drive share link)</label>
        <input
          id="team-logo"
          className="input"
          value={logoUrl}
          onChange={(e) => setLogoUrl(e.target.value)}
          placeholder="https://..."
        />
      </div>

      {logoUrl && (
        <div style={{ marginBottom: "1rem" }}>
          <span style={{ display: "block", fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "0.35rem" }}>
            Logo Preview
          </span>
          <SafeImage src={logoUrl} alt="Team logo preview" style={{ maxHeight: 72 }} />
        </div>
      )}

      <div className="field">
        <label htmlFor="team-username">Team Login Username</label>
        <input
          id="team-username"
          className="input mono"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          placeholder="e.g. neuralsparks"
        />
      </div>

      {!isEditing && (
        <div className="field">
          <label htmlFor="team-password">Initial Password (min 6 chars)</label>
          <input
            id="team-password"
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </div>
      )}

      <div className="field">
        <label htmlFor="team-room">Assigned Room (max 12 teams/room)</label>
        <select
          id="team-room"
          className="input"
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
        >
          <option value="">Unassigned</option>
          {rooms.map((room) => {
            const isCurrent = (initialTeam?.roomId?._id || initialTeam?.roomId) === room._id;
            const full = !isCurrent && (room.teamCount || 0) >= (room.capacity || 12);
            return (
              <option key={room._id} value={room._id} disabled={full}>
                {room.name} ({room.code}) — {room.teamCount || 0}/{room.capacity || 12} teams{full ? " [Full]" : ""}
              </option>
            );
          })}
        </select>
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: "0.55rem", marginBottom: "1.25rem", cursor: "pointer" }}>
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
        />
        <span>Account active</span>
      </label>

      <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving ? "Saving..." : isEditing ? "Update Team" : "Create Team"}
        </Button>
      </div>
    </form>
  );
}
