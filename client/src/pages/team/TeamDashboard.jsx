import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import gsap from "gsap";
import { api } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { Loader } from "../../components/common/Loader.jsx";
import { SafeImage } from "../../components/common/SafeImage.jsx";
import { ExpeditionNode3D } from "../../components/team/ExpeditionNode3D.jsx";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const EXPEDITION_NODES = [
  {
    key: "easy",
    level: "01",
    shortLabel: "Easy",
    route: "/team/stage/easy",
    accent: "#34d399",
    orbBg: "radial-gradient(circle at 32% 24%, #6ee7b7 0%, #10b981 42%, #064e3b 100%)",
    glow: "rgba(52, 211, 153, 0.72)",
    x: 260,
    y: 625,
    lockHint: "Complete Easy first."
  },
  {
    key: "medium",
    level: "02",
    shortLabel: "Medium",
    route: "/team/stage/medium",
    accent: "#38bdf8",
    orbBg: "radial-gradient(circle at 32% 24%, #7dd3fc 0%, #0284c7 45%, #0c234a 100%)",
    glow: "rgba(56, 189, 248, 0.72)",
    x: 920,
    y: 505,
    lockHint: "Solve Stage 1 (Easy) to unlock Stage 2."
  },
  {
    key: "hard",
    level: "03",
    shortLabel: "Hard",
    route: "/team/stage/hard",
    accent: "#fb7185",
    orbBg: "radial-gradient(circle at 32% 24%, #fda4af 0%, #e11d48 45%, #4c0519 100%)",
    glow: "rgba(244, 63, 94, 0.72)",
    x: 280,
    y: 365,
    lockHint: "Solve Stage 2 (Medium) to unlock Stage 3."
  },
  {
    key: "bonus",
    level: "★",
    shortLabel: "Bonus",
    route: "/team/stage/bonus",
    accent: "#fbbf24",
    orbBg: "radial-gradient(circle at 32% 24%, #fde68a 0%, #f59e0b 45%, #78350f 100%)",
    glow: "rgba(251, 191, 36, 0.76)",
    x: 900,
    y: 230,
    lockHint: "Conquer Easy, Medium & Hard to unlock Bonus."
  },
  {
    key: "victory",
    level: "♛",
    shortLabel: "Summit",
    route: "/team/victory",
    accent: "#e879f9",
    orbBg: "radial-gradient(circle at 32% 24%, #f5d0fe 0%, #a855f7 45%, #3b0764 100%)",
    glow: "rgba(232, 121, 249, 0.78)",
    x: 600,
    y: 102,
    lockHint: "Unlock all 4 stages to reach the Summit."
  }
];

const ENTRY_PATH = "M 120 700 C 165 655, 210 640, 260 625";
const SEGMENT_PATHS = [
  "M 260 625 C 510 620, 680 520, 920 505",
  "M 920 505 C 670 490, 500 385, 280 365",
  "M 280 365 C 510 350, 680 245, 900 230",
  "M 900 230 C 860 155, 730 118, 600 102"
];

export function TeamDashboard() {
  const { account, logout } = useAuth();
  const navigate = useNavigate();
  const outletCtx = useOutletContext();
  const reducedMotion = usePrefersReducedMotion();

  const [progress, setProgress] = useState(null);
  const [localEvent, setLocalEvent] = useState(null);
  const [team, setTeam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lockNotice, setLockNotice] = useState("");
  const [isClimbing, setIsClimbing] = useState(false);

  const climberRef = useRef(null);
  const entryPathRef = useRef(null);
  const segmentRefs = useRef([]);
  const nodeRefs = useRef([]);
  const climbTlRef = useRef(null);
  const lockTimerRef = useRef(null);

  const loadData = useCallback(async () => {
    try {
      const [meRes, progRes] = await Promise.all([
        api.get("/team/me"),
        api.get("/team/progress")
      ]);
      setTeam(meRes.data.team || null);
      setProgress(progRes.data.progress || null);
      setLocalEvent(progRes.data.event || null);
    } catch {
      setProgress({
        stageStatus: { easy: "available", medium: "locked", hard: "locked", bonus: "locked" },
        completedCounts: {},
        questionCounts: {}
      });
    } finally {
      setLoading(false);
    }
  }, []);

  const activeEvent = outletCtx?.event || localEvent;
  const countdown = outletCtx?.countdown;
  const testUnlockedStages = progress?.testingAccess?.unlockedStages || [];
  const hasTestBypass = Boolean(
    progress?.testingAccess?.bypassEventWait || testUnlockedStages.length > 0
  );
  const waitingToStart = activeEvent ? !activeEvent.hasStarted && !hasTestBypass : false;
  const eventEnded = Boolean(activeEvent?.isCompleted);

  useEffect(() => {
    loadData();
    return () => {
      climbTlRef.current?.kill();
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    };
  }, [loadData]);

  const stageStatus = progress?.stageStatus || {
    easy: "available",
    medium: "locked",
    hard: "locked",
    bonus: "locked"
  };

  const getNodeState = useCallback(
    (key) => {
      if (waitingToStart) {
        return "locked";
      }
      if (key === "victory") {
        const allDone = ["easy", "medium", "hard", "bonus"].every((s) => stageStatus[s] === "completed");
        return allDone ? "available" : "locked";
      }
      if (testUnlockedStages.includes(key) && stageStatus[key] !== "completed") {
        return "available";
      }
      return stageStatus[key] || (key === "easy" ? "available" : "locked");
    },
    [stageStatus, testUnlockedStages, waitingToStart]
  );

  const frontierIdx = (() => {
    if (waitingToStart) return 0;
    if (getNodeState("victory") === "available") return 4;
    for (let i = 3; i >= 0; i--) {
      const st = getNodeState(EXPEDITION_NODES[i].key);
      if (st === "available" || st === "completed") return i;
    }
    return 0;
  })();

  const runClimbAnimation = useCallback(
    (startIdx, endIdx) => {
      const climber = climberRef.current;
      if (!climber) return;

      climbTlRef.current?.kill();

      const setClimberAtPoint = (x, y, hopOffset = 0) => {
        climber.style.left = `${(x / 1200) * 100}%`;
        climber.style.top = `${((y - hopOffset) / 720) * 100}%`;
      };

      segmentRefs.current.forEach((pathEl, idx) => {
        if (!pathEl) return;
        const len = pathEl.getTotalLength();
        pathEl.style.strokeDasharray = `${len}`;
        pathEl.style.strokeDashoffset = idx < startIdx ? "0" : `${len}`;
      });

      if (reducedMotion) {
        const target = EXPEDITION_NODES[endIdx];
        setClimberAtPoint(target.x, target.y, 0);
        segmentRefs.current.forEach((pathEl, idx) => {
          if (!pathEl) return;
          const len = pathEl.getTotalLength();
          pathEl.style.strokeDasharray = `${len}`;
          pathEl.style.strokeDashoffset = idx < endIdx ? "0" : `${len}`;
        });
        return;
      }

      setIsClimbing(true);
      const tl = gsap.timeline({
        onComplete: () => {
          setIsClimbing(false);
          const teamId = account?.id || "team";
          try {
            window.sessionStorage.setItem(`b2b_climber_idx_${teamId}`, String(endIdx));
          } catch {
            // ignore storage errors
          }
        }
      });

      if (startIdx >= endIdx && endIdx === 0 && entryPathRef.current) {
        const entryEl = entryPathRef.current;
        const entryLen = entryEl.getTotalLength();
        const startPt = entryEl.getPointAtLength(0);
        setClimberAtPoint(startPt.x, startPt.y, 0);

        const proxy = { t: 0 };
        tl.to(proxy, {
          t: 1,
          duration: 1.05,
          ease: "power2.inOut",
          onUpdate: () => {
            const pt = entryEl.getPointAtLength(entryLen * proxy.t);
            const hop = Math.abs(Math.sin(proxy.t * Math.PI * 2)) * 20;
            setClimberAtPoint(pt.x, pt.y, hop);
          }
        });
      } else {
        const fromNode = EXPEDITION_NODES[startIdx];
        setClimberAtPoint(fromNode.x, fromNode.y, 0);

        for (let segIdx = startIdx; segIdx < endIdx; segIdx++) {
          const pathEl = segmentRefs.current[segIdx];
          if (!pathEl) continue;
          const len = pathEl.getTotalLength();
          const proxy = { t: 0 };

          tl.to(
            proxy,
            {
              t: 1,
              duration: 0.92,
              ease: "power2.inOut",
              onUpdate: () => {
                const pt = pathEl.getPointAtLength(len * proxy.t);
                const hop = Math.abs(Math.sin(proxy.t * Math.PI * 3)) * 18;
                setClimberAtPoint(pt.x, pt.y, hop);
                pathEl.style.strokeDashoffset = `${len * (1 - proxy.t)}`;
              }
            },
            segIdx === startIdx ? "+=0.12" : "+=0.06"
          );

          const targetNodeEl = nodeRefs.current[segIdx + 1];
          if (targetNodeEl) {
            tl.fromTo(
              targetNodeEl,
              { scale: 0.92 },
              { scale: 1.14, duration: 0.2, ease: "back.out(2.2)", yoyo: true, repeat: 1 }
            );
          }
        }
      }

      const landingEl = nodeRefs.current[endIdx];
      if (landingEl) {
        tl.to(landingEl, { scale: 1.09, duration: 0.22, yoyo: true, repeat: 1, ease: "power2.out" });
      }
      tl.fromTo(
        climber,
        { scale: 0.9 },
        { scale: 1.18, duration: 0.22, yoyo: true, repeat: 1, ease: "back.out(2)" },
        "-=0.2"
      );

      climbTlRef.current = tl;
    },
    [account?.id, reducedMotion]
  );

  useEffect(() => {
    if (loading || !progress) return;

    const teamId = account?.id || "team";
    let prevIdx = 0;
    try {
      const saved = window.sessionStorage.getItem(`b2b_climber_idx_${teamId}`);
      if (saved !== null) {
        const parsed = Number(saved);
        if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= frontierIdx) {
          prevIdx = parsed;
        }
      }
    } catch {
      prevIdx = 0;
    }

    runClimbAnimation(prevIdx, frontierIdx);
  }, [loading, progress, frontierIdx, account?.id, runClimbAnimation]);

  const handleNodeClick = (node, idx) => {
    if (waitingToStart) {
      setLockNotice("Waiting for the Event Admin to start the competition.");
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
      lockTimerRef.current = setTimeout(() => setLockNotice(""), 3000);
      const nodeEl = nodeRefs.current[idx];
      if (nodeEl && !reducedMotion) {
        gsap.fromTo(nodeEl, { x: -8 }, { x: 0, duration: 0.36, ease: "elastic.out(1.2, 0.3)" });
      }
      return;
    }

    if (eventEnded && node.key !== "victory") {
      setLockNotice("Event time has ended. Competition is completed.");
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
      lockTimerRef.current = setTimeout(() => setLockNotice(""), 3000);
      return;
    }

    const status = getNodeState(node.key);
    if (status === "locked") {
      setLockNotice(node.lockHint);
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
      lockTimerRef.current = setTimeout(() => setLockNotice(""), 3000);

      const nodeEl = nodeRefs.current[idx];
      if (nodeEl && !reducedMotion) {
        gsap.fromTo(
          nodeEl,
          { x: -8 },
          { x: 0, duration: 0.36, ease: "elastic.out(1.2, 0.3)" }
        );
      }
      return;
    }

    if (outletCtx?.navigateWithPortal) {
      outletCtx.navigateWithPortal(node.route, node.key);
    } else {
      navigate(node.route);
    }
  };

  if (loading) {
    return <Loader label="Loading B2B Map..." />;
  }

  const displayTeam = team || account;
  const activeNode = EXPEDITION_NODES[frontierIdx];

  const durationLabel = (() => {
    const mins = activeEvent?.durationMinutes || 150;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
  })();

  return (
    <div className="b2b-immersive-map">
      {activeEvent && (
        <div
          className={`b2b-map-event-banner ${
            waitingToStart
              ? "b2b-map-event-banner--waiting"
              : eventEnded
                ? "b2b-map-event-banner--ended"
                : countdown?.isUrgent
                  ? "b2b-map-event-banner--urgent"
                  : ""
          }`}
          role="status"
        >
          {waitingToStart ? (
            <>
              <span className="ra-live-dot" style={{ background: "#fbbf24", boxShadow: "0 0 12px #fbbf24" }} />
              <span>
                Waiting for Admin to Start Event · Planned Duration:{" "}
                <strong className="mono">{durationLabel}</strong>
              </span>
            </>
          ) : !activeEvent?.hasStarted && hasTestBypass ? (
            <>
              <span className="ra-live-dot" style={{ background: "#38bdf8", boxShadow: "0 0 12px #38bdf8" }} />
              <span>
                Testing Access Enabled · Other teams still waiting for Admin Start
              </span>
            </>
          ) : eventEnded ? (
            <span>Event Completed · Time&apos;s Up!</span>
          ) : (
            <>
              <span className="ra-live-dot" />
              <span>
                Time Left:{" "}
                <strong className="mono" style={{ fontSize: "0.95rem" }}>
                  {countdown?.formatted || "00:00:00"}
                </strong>
              </span>
            </>
          )}
        </div>
      )}

      {lockNotice && (
        <div className="alert alert--error b2b-map-toast" role="status">
          {lockNotice}
        </div>
      )}

      {/* SVG Winding Trail immersed directly on screen */}
      <svg
        className="b2b-map-svg"
        viewBox="0 0 1200 720"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="b2bTrailGlow" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="32%" stopColor="#38bdf8" />
            <stop offset="66%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#e879f9" />
          </linearGradient>
          <filter id="b2bSoftNeon" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path
          ref={entryPathRef}
          d={ENTRY_PATH}
          fill="none"
          stroke="rgba(52, 211, 153, 0.52)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="10 12"
        />

        {SEGMENT_PATHS.map((d, idx) => (
          <g key={idx}>
            <path
              d={d}
              fill="none"
              stroke="rgba(255, 255, 255, 0.16)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray="16 16"
            />
            <path
              ref={(el) => {
                segmentRefs.current[idx] = el;
              }}
              d={d}
              fill="none"
              stroke="url(#b2bTrailGlow)"
              strokeWidth="8"
              strokeLinecap="round"
              filter="url(#b2bSoftNeon)"
            />
          </g>
        ))}
      </svg>

      {/* Climbing Team Explorer Token */}
      <div
        ref={climberRef}
        className="b2b-map-climber"
        style={{
          left: `${(EXPEDITION_NODES[0].x / 1200) * 100}%`,
          top: `${(EXPEDITION_NODES[0].y / 720) * 100}%`
        }}
        aria-hidden="true"
      >
        <div className="b2b-map-climber__pin">
          {displayTeam?.logoUrl ? (
            <SafeImage
              src={displayTeam.logoUrl}
              alt={displayTeam.name || "Team"}
              fallbackText={(displayTeam?.name || "TM").slice(0, 2).toUpperCase()}
              style={{ width: "100%", height: "100%", borderRadius: "999px", objectFit: "cover" }}
            />
          ) : (
            <span>{(displayTeam?.name || "TM").slice(0, 2).toUpperCase()}</span>
          )}
        </div>
      </div>

      {/* Pure Symbol 3D Medallions */}
      {EXPEDITION_NODES.map((node, idx) => {
        const status = getNodeState(node.key);
        const isLocked = status === "locked";
        const isCompleted = status === "completed";
        const isFrontier = idx === frontierIdx && !isLocked;
        const solved = progress?.completedCounts?.[node.key] ?? 0;
        const total = progress?.questionCounts?.[node.key] ?? 0;

        return (
          <div
            key={node.key}
            className="b2b-map-node-wrap"
            style={{
              left: `${(node.x / 1200) * 100}%`,
              top: `${(node.y / 720) * 100}%`,
              "--node-accent": node.accent,
              "--node-orb": node.orbBg,
              "--node-glow": node.glow
            }}
          >
            <button
              ref={(el) => {
                nodeRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => handleNodeClick(node, idx)}
              className={`b2b-map-stage-btn ${
                isLocked
                  ? "b2b-map-stage-btn--locked"
                  : isCompleted
                    ? "b2b-map-stage-btn--done"
                    : "b2b-map-stage-btn--active"
              }`}
              title={`${node.shortLabel} (${status})`}
              aria-label={`${node.shortLabel} — ${status}`}
            >
              <span className="b2b-map-pedestal" aria-hidden="true" />
              {isFrontier && <span className="b2b-map-medallion__pulse" aria-hidden="true" />}
              {isFrontier && (
                <span className="b2b-map-play-chip" aria-hidden="true">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                </span>
              )}

              <ExpeditionNode3D stageKey={node.key} locked={isLocked} completed={isCompleted} />

              {isCompleted && (
                <div className="b2b-map-stars" aria-label="Completed">
                  <span>★</span>
                  <span>★</span>
                  <span>★</span>
                </div>
              )}
            </button>

            <div className="b2b-map-chip mono" style={{ color: isLocked ? "#94a3b8" : node.accent }}>
              <span>{node.shortLabel}</span>
              {!isLocked && node.key !== "victory" && total > 0 && (
                <span className="b2b-map-chip__count">
                  {solved}/{total}
                </span>
              )}
            </div>
          </div>
        );
      })}

      {/* Floating Minimal Icon Controls */}
      <div className="b2b-map-fab-row">
        <button
          type="button"
          className="b2b-map-fab"
          onClick={async () => {
            await logout();
            navigate("/team/login");
          }}
          title="Sign Out"
          aria-label="Sign Out"
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
        </button>

        <button
          type="button"
          className="b2b-map-fab"
          disabled={isClimbing}
          onClick={() => runClimbAnimation(0, frontierIdx)}
          title="Replay Climb Animation"
          aria-label="Replay Climb Animation"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>

        <button
          type="button"
          className="b2b-map-fab b2b-map-fab--play"
          onClick={() => handleNodeClick(activeNode, frontierIdx)}
          title={`Enter ${activeNode.shortLabel}`}
          aria-label={`Enter ${activeNode.shortLabel}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <polygon points="6 3 20 12 6 21 6 3" />
          </svg>
        </button>
      </div>
    </div>
  );
}
