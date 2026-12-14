import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import gsap from "gsap";
import { STAGE_META } from "../../utils/stageMeta.js";
import { Button } from "../common/Button.jsx";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

export function StageCard({ stageKey, status = "locked", completedCount = 0, totalCount = 0 }) {
  const navigate = useNavigate();
  const cardRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const meta = STAGE_META[stageKey];
  const isLocked = status === "locked";

  const handleLockedClick = () => {
    if (!reducedMotion && cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { x: -6 },
        { x: 0, duration: 0.35, ease: "elastic.out(1, 0.3)" }
      );
    }
  };

  return (
    <div
      ref={cardRef}
      className="card card--stage"
      data-stage-theme={stageKey}
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: "1rem",
        opacity: isLocked ? 0.78 : 1
      }}
    >
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.5rem" }}>
          <span className="mono" style={{ fontSize: "0.78rem", color: "var(--stage-accent)", fontWeight: 700 }}>
            {meta.number.toUpperCase()}
          </span>
          <span className={`badge badge--${status}`}>
            {status === "locked" ? "Locked" : status === "completed" ? "Completed" : "Available"}
          </span>
        </div>

        <h3 style={{ fontSize: "1.25rem", marginBottom: "0.35rem" }}>{meta.label}</h3>
        <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          {isLocked ? meta.prerequisiteText : meta.subtitle}
        </p>
      </div>

      <div>
        <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "0.75rem" }}>
          Questions completed: <strong style={{ color: "var(--text-primary)" }}>{completedCount}</strong> / {totalCount}
        </div>

        {isLocked ? (
          <Button
            variant="secondary"
            onClick={handleLockedClick}
            style={{ width: "100%" }}
            title={meta.prerequisiteText}
          >
            Locked — View Prerequisite
          </Button>
        ) : (
          <Button
            variant="primary"
            onClick={() => navigate(meta.route)}
            style={{ width: "100%" }}
          >
            {status === "completed" ? `Review ${meta.label}` : `Enter ${meta.label}`}
          </Button>
        )}
      </div>
    </div>
  );
}
