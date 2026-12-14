import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import gsap from "gsap";
import { AnimatedBackdrop } from "../components/common/AnimatedBackdrop.jsx";
import { WaterBackdrop } from "../components/common/WaterBackdrop.jsx";
import { ChessEmberBackdrop } from "../components/common/ChessEmberBackdrop.jsx";
import { GoldCoinsBackdrop } from "../components/common/GoldCoinsBackdrop.jsx";
import { VictoryBackdrop } from "../components/common/VictoryBackdrop.jsx";
import { DimensionPortal } from "../components/common/DimensionPortal.jsx";
import { B2BLogo } from "../components/branding/B2BLogo.jsx";
import { SafeImage } from "../components/common/SafeImage.jsx";
import { Button } from "../components/common/Button.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";
import { STAGE_LIST, STAGE_META } from "../utils/stageMeta.js";

function detectStageTheme(pathname) {
  if (/\/team\/victory/i.test(pathname)) return "victory";
  const match = pathname.match(/\/team\/stage\/(easy|medium|hard|bonus)/i);
  return match ? match[1].toLowerCase() : "easy";
}

/**
 * Team arena layout with persistent top navbar showing:
 * - Team profile (logo, name, members)
 * - Number of questions solved (live-updated on submission)
 * - Active puzzle stage indicator & unlocked stage navigation
 */
export function TeamLayout() {
  const { account, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const stageTheme = detectStageTheme(location.pathname);

  const [team, setTeam] = useState(null);
  const [progress, setProgress] = useState(null);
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
    } catch {
      // Handled gracefully by auth/stage guards
    }
  }, []);

  useEffect(() => {
    refreshProgress();
  }, [refreshProgress, location.pathname]);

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
        puzzleHeading: resolvedStage === "victory" ? "Conquest" : "Arena",
        label: resolvedStage === "victory" ? "5-Player Ludo" : resolvedStage
      };
      setPortalState({
        active: true,
        targetTheme: resolvedStage,
        phaseLabel:
          resolvedStage === "victory"
            ? "Opening Conquest Portal · 5-Player Ludo"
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

  const handleLogout = async () => {
    await logout();
    navigate("/team/login");
  };

  const displayTeam = team || account;
  const stageStatus = progress?.stageStatus || {};
  const allConquered = STAGE_LIST.every((k) => stageStatus[k] === "completed");

  const totalSolved = progress?.completedQuestionIds?.length ?? 0;
  const totalQuestions = Object.values(progress?.questionCounts || {}).reduce(
    (sum, n) => sum + (Number(n) || 0),
    0
  );
  const stageSolved = progress?.completedCounts?.[stageTheme] ?? 0;
  const stageTotal = progress?.questionCounts?.[stageTheme] ?? 0;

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

          {/* Unlocked Stage Pills */}
          <div className="team-navbar__center">
            <nav className="team-navbar__stages" aria-label="Puzzle stages">
              {STAGE_LIST.map((key) => {
                const st = stageStatus[key] || (key === "easy" ? "available" : "locked");
                const isCurrent = key === stageTheme;
                const isLocked = st === "locked";
                return isLocked ? (
                  <span
                    key={key}
                    data-portal-item
                    className="stage-nav-pill stage-nav-pill--locked"
                    title={STAGE_META[key].prerequisiteText}
                  >
                    {STAGE_META[key].label}
                  </span>
                ) : (
                  <button
                    key={key}
                    type="button"
                    data-portal-item
                    disabled={portalState.active}
                    onClick={() => navigateWithPortal(STAGE_META[key].route, key)}
                    className={`stage-nav-pill ${isCurrent ? "stage-nav-pill--current" : ""} ${
                      st === "completed" ? "stage-nav-pill--done" : ""
                    }`}
                  >
                    {STAGE_META[key].label}
                  </button>
                );
              })}
              {allConquered && (
                <button
                  type="button"
                  data-portal-item
                  disabled={portalState.active}
                  onClick={() => navigateWithPortal("/team/victory", "victory")}
                  className={`stage-nav-pill stage-nav-pill--victory ${
                    stageTheme === "victory" ? "stage-nav-pill--current" : ""
                  }`}
                >
                  Ludo Lounge
                </button>
              )}
            </nav>
          </div>

          {/* Solved Count + Sign Out */}
          <div className="team-navbar__right">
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

            <div className="team-navbar__signout" data-portal-item>
              <Button variant="secondary" size="sm" onClick={handleLogout}>
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main ref={mainRef} className="team-stage-main">
        <Outlet context={{ refreshProgress, navigateWithPortal }} />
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
