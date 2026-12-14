import { forwardRef } from "react";

const STREAK_ANGLES = Array.from({ length: 18 }, (_, idx) => idx * 20);

/**
 * Full-screen dimensional portal overlay rendered during stage transitions.
 * Driven externally via GSAP timeline in TeamLayout (`overlayRef` + inner `.portal-vortex`).
 */
export const DimensionPortal = forwardRef(function DimensionPortal(
  { active, targetTheme = "medium", phaseLabel = "Shifting Dimension" },
  ref
) {
  return (
    <div
      ref={ref}
      className={`portal-overlay ${active ? "portal-overlay--active" : ""}`}
      data-portal-theme={targetTheme}
      aria-hidden={!active}
    >
      <div className="portal-backdrop-veil" />
      <div className="portal-vortex">
        <div className="portal-halo" />
        <div className="portal-suction-wave portal-suction-wave--1" />
        <div className="portal-suction-wave portal-suction-wave--2" />
        <div className="portal-ring portal-ring--outer" />
        <div className="portal-ring portal-ring--mid" />
        <div className="portal-ring portal-ring--inner" />
        <div className="portal-streaks" aria-hidden="true">
          {STREAK_ANGLES.map((deg) => (
            <span
              key={deg}
              className="portal-streak"
              style={{ "--streak-deg": `${deg}deg` }}
            />
          ))}
        </div>
        <div className="portal-core">
          <div className="portal-core__pulse" />
        </div>
        <div className="portal-caption mono">{phaseLabel}</div>
      </div>
    </div>
  );
});
