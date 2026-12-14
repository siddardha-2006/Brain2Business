import { SafeImage } from "../common/SafeImage.jsx";

export function TeamHeader({ team }) {
  if (!team) return null;

  return (
    <div className="card" style={{ display: "flex", alignItems: "center", gap: "1.25rem", flexWrap: "wrap" }}>
      <div style={{ width: 68, height: 68, flexShrink: 0 }}>
        {team.logoUrl ? (
          <SafeImage
            src={team.logoUrl}
            alt={`${team.name} logo`}
            fallbackText={team.name?.slice(0, 2).toUpperCase()}
            style={{ width: 68, height: 68, borderRadius: "14px", objectFit: "cover" }}
          />
        ) : (
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: "14px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(135deg, rgba(34,211,238,0.22), rgba(99,102,241,0.24))",
              border: "1px solid var(--border-strong)",
              fontFamily: "Space Grotesk, sans-serif",
              fontWeight: 700,
              fontSize: "1.35rem"
            }}
          >
            {team.name?.slice(0, 2).toUpperCase()}
          </div>
        )}
      </div>

      <div style={{ flex: 1, minWidth: 200 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
          <h1 style={{ fontSize: "1.55rem" }}>{team.name}</h1>
          <span className="badge mono">@{team.username}</span>
        </div>
        <p style={{ margin: "0.35rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
          Members: {Array.isArray(team.members) && team.members.length > 0 ? team.members.join(" · ") : "None listed"}
        </p>
      </div>
    </div>
  );
}
