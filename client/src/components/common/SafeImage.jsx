import { useEffect, useState } from "react";

export function SafeImage({
  src,
  alt = "Visual asset",
  fallbackText = "Image unavailable",
  style = {},
  className = ""
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div
        className={className}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "1rem",
          borderRadius: "12px",
          border: "1px dashed var(--border-strong)",
          background: "rgba(15, 23, 42, 0.55)",
          color: "var(--text-muted)",
          fontSize: "0.85rem",
          textAlign: "center",
          ...style
        }}
        role="img"
        aria-label={alt || fallbackText}
      >
        {fallbackText}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      style={{
        maxWidth: "100%",
        borderRadius: "12px",
        objectFit: "contain",
        ...style
      }}
      onError={() => setFailed(true)}
      loading="lazy"
      referrerPolicy="no-referrer"
    />
  );
}
