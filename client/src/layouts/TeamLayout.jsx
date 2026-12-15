import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import gsap from "gsap";
import { AnimatedBackdrop } from "../components/common/AnimatedBackdrop.jsx";
import { WaterBackdrop } from "../components/common/WaterBackdrop.jsx";
import { ChessEmberBackdrop } from "../components/common/ChessEmberBackdrop.jsx";
import { GoldCoinsBackdrop } from "../components/common/GoldCoinsBackdrop.jsx";
import { VictoryBackdrop } from "../components/common/VictoryBackdrop.jsx";
import { ExpeditionMapBackdrop } from "../components/common/ExpeditionMapBackdrop.jsx";
import { DimensionPortal } from "../components/common/DimensionPortal.jsx";
import { B2BLogo } from "../components/branding/B2BLogo.jsx";
import { SafeImage } from "../components/common/SafeImage.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useEventCountdown } from "../hooks/useEventCountdown.js";
import { api } from "../services/api.js";
import { STAGE_META } from "../utils/stageMeta.js";

function detectStageTheme(pathname) {
  if (/\/team\/victory/i.test(pathname)) return "victory";
  const match = pathname.match(/\/team\/stage\/(easy|medium|hard|bonus)/i);
  if (match) return match[1].toLowerCase();
  return "map";
}

function CurrentLevelIcon({ stageTheme }) {
  const labelMap = {
    map: "Expedition Map",
    easy: "Level 1 · Easy",
    medium: "Level 2 · Medium",
    hard: "Level 3 · Hard",
    bonus: "Bonus Vault",
    victory: "Summit Ludo"
  };

  const renderGlyph = () => {
    switch (stageTheme) {
      case "easy":
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802.48-.968.925a2.501 2.501 0 1 1-3.214-3.214c.446-.166.995-.497.925-.968a.979.979 0 0 1 .276-.837l1.61-1.61a2.404 2.404 0 0 1 1.705-.707c.617 0 1.234.236 1.704.706l.153.153Z" />
            <path d="M4.5 4.5h5.5v5.5H4.5z" />
            <path d="M4.5 13.5h5.5V19H4.5z" />
          </svg>
        );
      case "medium":
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
            <path d="m3.3 7 8.7 5 8.7-5" />
            <path d="M12 22V12" />
          </svg>
        );
      case "hard":
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z" />
            <path d="M5 21h14" />
          </svg>
        );
      case "bonus":
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 3h12l4 6-10 13L2 9Z" />
            <path d="M11 3 8 9l4 13 4-13-3-6" />
            <path d="M2 9h20" />
          </svg>
        );
      case "victory":
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
            <path d="M4 22h16" />
            <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
          </svg>
        );
      default:
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
            <line x1="9" y1="3" x2="9" y2="18" />
            <line x1="15" y1="6" x2="15" y2="21" />
          </svg>
        );
    }
  };

  return (
    <div
      className="team-navbar__level-badge"
      data-portal-item
      title={labelMap[stageTheme] || stageTheme}
      aria-label={`Current level: ${labelMap[stageTheme] || stageTheme}`}
    >
      <span className="team-navbar__level-icon" aria-hidden="true">
        {renderGlyph()}
      </span>
      <span className="team-navbar__level-text mono">
        {labelMap[stageTheme] || stageTheme}
      </span>
    </div>
  );
}

/**
 * Team arena layout with persistent top navbar showing:
 * - Team profile (logo, name, members)
 * - Number of questions solved (live-updated on submission)
 * - Active puzzle stage indicator & unlocked stage navigation
 */
export function TeamLayout() {
  const { account } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const stageTheme = detectStageTheme(location.pathname);

  const [team, setTeam] = useState(null);
  const [progress, setProgress] = useState(null);
  const [eventInfo, setEventInfo] = useState(null);
  const [portalState, setPortalState] = useState({
    active: false,
    targetTheme: stageTheme,
    phaseLabel: "Shifting Dimension"
  });

  const portalRef = useRef(null);
  const navbarRef = useRef(null);
  const mainRef = useRef(null);
  const portalTlRef = useRef(null);
  const isTransitioningRef = useRef(false);

  const refreshProgress = useCallback(async () => {
    try {
      const [meRes, progRes] = await Promise.all([
        api.get("/team/me"),
        api.get("/team/progress")
      ]);
      setTeam(meRes.data.team || null);
      setProgress(progRes.data.progress || null);
      setEventInfo(progRes.data.event || null);
    } catch {
      // Handled gracefully by auth/stage guards
    }
  }, []);

  const countdown = useEventCountdown(eventInfo, refreshProgress);

  useEffect(() => {
    refreshProgress();
  }, [refreshProgress, location.pathname]);

  // Poll while waiting for Admin to start the event (5s) or periodically while live (30s)
  useEffect(() => {
    const intervalMs = eventInfo && !eventInfo.hasStarted ? 5000 : 30000;
    const timer = setInterval(refreshProgress, intervalMs);
    return () => clearInterval(timer);
  }, [eventInfo?.hasStarted, refreshProgress]);

  useEffect(() => {
    return () => {
      portalTlRef.current?.kill();
    };
  }, []);

  const navigateWithPortal = useCallback(
    (targetRoute, targetStageOverride) => {
      if (!targetRoute || isTransitioningRef.current) return;
      if (targetRoute === location.pathname) return;

      const resolvedStage = targetStageOverride || detectStageTheme(targetRoute);
      const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      if (reducedMotion || !portalRef.current) {
        navigate(targetRoute);
        return;
      }

      isTransitioningRef.current = true;
      portalTlRef.current?.kill();

      const targetMeta = STAGE_META[resolvedStage] || {
        puzzleHeading: resolvedStage === "victory" ? "Conquest" : resolvedStage === "map" ? "Expedition" : "Arena",
        label: resolvedStage === "victory" ? "5-Player Ludo" : resolvedStage === "map" ? "Level Map" : resolvedStage
      };
      setPortalState({
        active: true,
        targetTheme: resolvedStage,
        phaseLabel:
          resolvedStage === "victory"
            ? "Opening Conquest Portal · 5-Player Ludo"
            : resolvedStage === "map"
              ? "Returning to Strategic Expedition Map"
              : `Entering ${targetMeta.puzzleHeading} · ${targetMeta.label}`
      });

      requestAnimationFrame(() => {
        const overlay = portalRef.current;
        const navbar = navbarRef.current;
        if (!overlay || !navbar) {
          isTransitioningRef.current = false;
          navigate(targetRoute);
          return;
        }

        const veil = overlay.querySelector(".portal-backdrop-veil");
        const vortex = overlay.querySelector(".portal-vortex");
        const ringOuter = overlay.querySelector(".portal-ring--outer");
        const ringMid = overlay.querySelector(".portal-ring--mid");
        const ringInner = overlay.querySelector(".portal-ring--inner");
        const streaks = overlay.querySelector(".portal-streaks");
        const waves = overlay.querySelectorAll(".portal-suction-wave");
        const core = overlay.querySelector(".portal-core");
        const caption = overlay.querySelector(".portal-caption");

        const navItems = Array.from(navbar.querySelectorAll("[data-portal-item]"));
        gsap.set(navItems, { clearProps: "transform,opacity,filter" });

        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const offsets = navItems.map((el) => {
          const rect = el.getBoundingClientRect();
          return {
            el,
            dx: cx - (rect.left + rect.width / 2),
            dy: cy - (rect.top + rect.height / 2)
          };
        });

        const tl = gsap.timeline({
          onComplete: () => {
            const latestItems = Array.from(navbar.querySelectorAll("[data-portal-item]"));
            gsap.set(latestItems, { clearProps: "transform,opacity,filter" });
            if (mainRef.current) {
              gsap.set(mainRef.current, { clearProps: "transform,opacity,filter" });
            }
            setPortalState((prev) => ({ ...prev, active: false }));
            isTransitioningRef.current = false;
          }
        });
        portalTlRef.current = tl;

        // 1. Open portal first so navbar items clearly detach and fly into it
        tl.fromTo(
          veil,
          { opacity: 0 },
          { opacity: 1, duration: 0.42, ease: "power2.out" },
          0
        )
          .fromTo(
            vortex,
            { scale: 0.05, opacity: 0, rotation: -140 },
            { scale: 1, opacity: 1, rotation: 0, duration: 0.52, ease: "back.out(1.2)" },
            0
          )
          .fromTo(
            caption,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.34, ease: "power2.out" },
            0.18
          )
          .to(ringOuter, { rotation: "+=900", duration: 2.65, ease: "none" }, 0)
          .to(ringMid, { rotation: "-=1200", duration: 2.65, ease: "none" }, 0)
          .to(ringInner, { rotation: "+=1500", duration: 2.65, ease: "none" }, 0)
          .to(streaks, { rotation: "+=720", duration: 2.65, ease: "none" }, 0)
          .fromTo(
            waves,
            { scale: 1.45, opacity: 0 },
            {
              scale: 0.12,
              opacity: 0.85,
              duration: 0.68,
              stagger: 0.28,
              repeat: 2,
              ease: "power2.in"
            },
            0.15
          );

        // 2. Absorb EVERY individual navbar element into the portal vortex one-by-one
        offsets.forEach(({ el, dx, dy }, idx) => {
          const startAt = 0.24 + idx * 0.055;
          const dir = idx % 2 === 0 ? 1 : -1;

          tl.to(
            el,
            {
              keyframes: [
                {
                  x: dx * 0.06,
                  y: 14,
                  scale: 1.08,
                  rotation: -8 * dir,
                  opacity: 1,
                  duration: 0.14,
                  ease: "power1.out"
                },
                {
                  x: dx * 0.7,
                  y: dy * 0.66,
                  scale: 0.56,
                  rotation: 125 * dir,
                  opacity: 0.96,
                  duration: 0.34,
                  ease: "power2.in"
                },
                {
                  x: dx,
                  y: dy,
                  scale: 0.05,
                  rotation: 260 * dir,
                  opacity: 0,
                  filter: "blur(3px)",
                  duration: 0.18,
                  ease: "power3.in"
                }
              ]
            },
            startAt
          );
        });

        // Pull active stage viewport into the portal concurrently
        if (mainRef.current) {
          tl.to(
            mainRef.current,
            {
              scale: 0.78,
              opacity: 0,
              filter: "blur(6px)",
              duration: 0.62,
              ease: "power2.in"
            },
            0.28
          );
        }

        const swallowEnd = 0.24 + Math.max(0, offsets.length - 1) * 0.055 + 0.66;
        const shiftAt = Math.max(1.22, swallowEnd - 0.04);

        // 3. Flash portal core & switch route/dimension once all navbar elements are inside
        tl.to(
          core,
          {
            scale: 1.85,
            duration: 0.16,
            ease: "power2.out",
            yoyo: true,
            repeat: 1
          },
          shiftAt - 0.06
        )
          .add(() => {
            navigate(targetRoute);
          }, shiftAt)
          .addLabel("emerge", shiftAt + 0.18);

        // 4. Open new dimension stage out of the portal
        if (mainRef.current) {
          tl.fromTo(
            mainRef.current,
            { scale: 0.8, opacity: 0, filter: "blur(6px)" },
            {
              scale: 1,
              opacity: 1,
              filter: "blur(0px)",
              duration: 0.58,
              ease: "power3.out"
            },
            "emerge"
          );
        }

        // 5. Eject all navbar elements back to their navbar slots wearing the new stage's theme
        offsets.forEach(({ el, dx, dy }, idx) => {
          const dir = idx % 2 === 0 ? 1 : -1;
          tl.fromTo(
            el,
            {
              x: dx,
              y: dy,
              scale: 0.08,
              rotation: -180 * dir,
              opacity: 0,
              filter: "blur(3px)"
            },
            {
              x: 0,
              y: 0,
              scale: 1,
              rotation: 0,
              opacity: 1,
              filter: "blur(0px)",
              duration: 0.56,
              ease: "back.out(1.3)"
            },
            `emerge+=${idx * 0.042}`
          );
        });

        const emergeEndOffset = Math.max(0.55, offsets.length * 0.042 + 0.38);

        // 6. Close portal cleanly after elements return
        tl.to(
          caption,
          { opacity: 0, y: -10, duration: 0.25, ease: "power2.in" },
          `emerge+=${emergeEndOffset - 0.12}`
        )
          .to(
            vortex,
            { scale: 0.04, opacity: 0, rotation: 110, duration: 0.45, ease: "power3.in" },
            `emerge+=${emergeEndOffset}`
          )
          .to(
            veil,
            { opacity: 0, duration: 0.4, ease: "power2.inOut" },
            `emerge+=${emergeEndOffset + 0.05}`
          );
      });
    },
    [location.pathname, navigate]
  );

  const displayTeam = team || account;

  const totalSolved = progress?.completedQuestionIds?.length ?? 0;
  const totalQuestions = Object.values(progress?.questionCounts || {}).reduce(
    (sum, n) => sum + (Number(n) || 0),
    0
  );
  const stageSolved = progress?.completedCounts?.[stageTheme] ?? 0;
  const stageTotal = progress?.questionCounts?.[stageTheme] ?? 0;
  const hasTestBypass = Boolean(
    progress?.testingAccess?.bypassEventWait ||
      (progress?.testingAccess?.unlockedStages?.length || 0) > 0
  );

  return (
    <div className="arena-shell jigsaw-viewport" data-stage-theme={stageTheme}>
      {stageTheme === "medium" ? (
        <WaterBackdrop />
      ) : stageTheme === "hard" ? (
        <ChessEmberBackdrop />
      ) : stageTheme === "bonus" ? (
        <GoldCoinsBackdrop />
      ) : stageTheme === "victory" ? (
        <VictoryBackdrop />
      ) : stageTheme === "map" ? (
        <ExpeditionMapBackdrop />
      ) : (
        <AnimatedBackdrop variant="stage" />
      )}

      <header ref={navbarRef} className={`team-navbar ${portalState.active ? "team-navbar--portal" : ""}`}>
        <div className="team-navbar__inner">
          {/* Team Profile */}
          <div className="team-navbar__profile">
            <div className="team-navbar__brand" data-portal-item>
              <B2BLogo variant="icon" size="sm" />
            </div>
            <div className="team-navbar__avatar" data-portal-item>
              {displayTeam?.logoUrl ? (
                <SafeImage
                  src={displayTeam.logoUrl}
                  alt={`${displayTeam.name || "Team"} logo`}
                  fallbackText={(displayTeam?.name || "TM").slice(0, 2).toUpperCase()}
                  style={{ width: 38, height: 38, borderRadius: 10, objectFit: "cover" }}
                />
              ) : (
                <span className="team-navbar__initials">
                  {(displayTeam?.name || "TM").slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="team-navbar__meta" data-portal-item>
              <div className="team-navbar__name">
                {displayTeam?.name || "Team"}
                {displayTeam?.username && (
                  <span className="team-navbar__handle mono">@{displayTeam.username}</span>
                )}
              </div>
              <div className="team-navbar__members">
                {Array.isArray(displayTeam?.members) && displayTeam.members.length > 0
                  ? displayTeam.members.join(" · ")
                  : "Team Profile"}
              </div>
            </div>
          </div>

          {/* Only Level Map Navigation Button + Current Level Icon */}
          <div className="team-navbar__center">
            <nav className="team-navbar__stages" aria-label="Puzzle navigation">
              <button
                type="button"
                data-portal-item
                disabled={portalState.active}
                onClick={() => navigateWithPortal("/team/dashboard", "map")}
                className={`stage-nav-pill ${stageTheme === "map" ? "stage-nav-pill--current" : ""}`}
              >
                Level Map
              </button>
            </nav>
            <CurrentLevelIcon stageTheme={stageTheme} />
          </div>

          {/* Solved Count + Live Event Countdown */}
          <div className="team-navbar__right">
            {eventInfo && (
              <div
                className={`team-navbar__timer ${
                  countdown.isUrgent ? "team-navbar__timer--urgent" : ""
                }`}
                data-portal-item
                title="Event Time Remaining"
              >
                <span className="team-navbar__label">
                  {!eventInfo.hasStarted
                    ? "Status"
                    : eventInfo.isCompleted
                      ? "Event Status"
                      : "Time Left"}
                </span>
                <strong className="mono">
                  {!eventInfo.hasStarted
                    ? hasTestBypass
                      ? "Test Mode"
                      : "Waiting"
                    : eventInfo.isCompleted
                      ? "Time Up"
                      : countdown.formatted}
                </strong>
              </div>
            )}

            <div className="team-navbar__solved" data-portal-item title="Questions solved">
              <span className="team-navbar__label">Questions Solved</span>
              <strong className="mono">
                {totalSolved}
                {totalQuestions > 0 ? ` / ${totalQuestions}` : ""}
              </strong>
              {stageTotal > 0 && (
                <span className="team-navbar__stage-sub mono">
                  ({stageSolved}/{stageTotal} here)
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      <main ref={mainRef} className={`team-stage-main ${stageTheme === "map" ? "team-stage-main--map" : ""}`}>
        <Outlet context={{ refreshProgress, navigateWithPortal, event: eventInfo, countdown }} />
      </main>

      <DimensionPortal
        ref={portalRef}
        active={portalState.active}
        targetTheme={portalState.targetTheme}
        phaseLabel={portalState.phaseLabel}
      />
    </div>
  );
}
