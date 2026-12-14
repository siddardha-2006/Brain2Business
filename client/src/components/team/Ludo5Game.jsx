import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  applyLudoMove,
  BOARD_GEO,
  createInitialPlayers,
  findNextActivePlayer,
  FINISH_PROGRESS,
  getLegalMoves,
  getStartTrackIndex,
  getTokenPoint,
  LUDO_COLORS,
  pickBotMove,
  SECTORS
} from "../../utils/ludo5Engine.js";
import { Button } from "../common/Button.jsx";

const DICE_PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

function DiceFace({ value, rolling, colorHex, onClick, disabled }) {
  const pips = DICE_PIPS[value] || DICE_PIPS[1];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`ludo-dice ${rolling ? "ludo-dice--rolling" : ""}`}
      style={{ "--dice-accent": colorHex }}
      aria-label={`Dice showing ${value}. Click to roll.`}
    >
      <div className="ludo-dice__grid">
        {Array.from({ length: 9 }, (_, i) => (
          <span
            key={i}
            className={`ludo-dice__pip ${pips.includes(i) ? "ludo-dice__pip--on" : ""}`}
          />
        ))}
      </div>
    </button>
  );
}

/**
 * Full 5-Player 3D Pentagon-Star Ludo game with configurable 1-5 human players + AI bots.
 */
export function Ludo5Game() {
  const [humanCount, setHumanCount] = useState(1);
  const [players, setPlayers] = useState(() => createInitialPlayers(1));
  const [turnIdx, setTurnIdx] = useState(0);
  const [turnPhase, setTurnPhase] = useState("roll"); // "roll" | "rolling" | "move" | "over"
  const [dice, setDice] = useState(6);
  const [sixStreak, setSixStreak] = useState(0);
  const [winnersOrder, setWinnersOrder] = useState([]);
  const [statusLog, setStatusLog] = useState("Player 1's turn — Roll the dice!");

  const botTimerRef = useRef(null);
  const rollTimerRef = useRef(null);

  const clearAllTimers = useCallback(() => {
    if (botTimerRef.current) clearTimeout(botTimerRef.current);
    if (rollTimerRef.current) clearTimeout(rollTimerRef.current);
  }, []);

  useEffect(() => () => clearAllTimers(), [clearAllTimers]);

  const startNewGame = useCallback(
    (newHumans = humanCount) => {
      clearAllTimers();
      setHumanCount(newHumans);
      setPlayers(createInitialPlayers(newHumans));
      setTurnIdx(0);
      setTurnPhase("roll");
      setDice(6);
      setSixStreak(0);
      setWinnersOrder([]);
      setStatusLog(
        `New 5-Player Match (${newHumans} Human, ${SECTORS - newHumans} Bot${
          SECTORS - newHumans === 1 ? "" : "s"
        }) — Player 1 roll!`
      );
    },
    [humanCount, clearAllTimers]
  );

  const activePlayer = players[turnIdx] || players[0];

  const legalMoves = useMemo(() => {
    if (turnPhase !== "move") return [];
    return getLegalMoves(players, turnIdx, dice);
  }, [players, turnIdx, dice, turnPhase]);

  const executeMove = useCallback(
    (move, rolledVal) => {
      const mover = players[turnIdx];
      const { players: nextPlayers, winnersOrder: nextWinners } = applyLudoMove(
        players,
        turnIdx,
        move,
        winnersOrder
      );

      setPlayers(nextPlayers);
      setWinnersOrder(nextWinners);

      if (nextWinners.length >= SECTORS - 1) {
        setTurnPhase("over");
        const champ = nextPlayers[nextWinners[0]];
        setStatusLog(`${champ.name} (${champ.colorName}) won the 5-Player Ludo Championship!`);
        return;
      }

      const moverFinishedAll = nextPlayers[turnIdx].tokens.every((t) => t >= FINISH_PROGRESS);
      const earnedBonus =
        !moverFinishedAll && (rolledVal === 6 || move.captures.length > 0 || move.reachesHome);

      if (moverFinishedAll) {
        const nextId = findNextActivePlayer(nextPlayers, turnIdx);
        setTurnIdx(nextId);
        setSixStreak(0);
        setTurnPhase("roll");
        setStatusLog(`${mover.name} finished all 4 tokens! ${nextPlayers[nextId].name}'s turn.`);
        return;
      }

      if (earnedBonus) {
        const reason =
          move.captures.length > 0
            ? "Capture! Bonus roll"
            : move.reachesHome
              ? "Home reached! Bonus roll"
              : "Rolled 6! Bonus roll";
        setTurnPhase("roll");
        setStatusLog(`${mover.name}: ${reason}!`);
      } else {
        const nextId = findNextActivePlayer(nextPlayers, turnIdx);
        setTurnIdx(nextId);
        setSixStreak(0);
        setTurnPhase("roll");
        setStatusLog(`${nextPlayers[nextId].name} (${nextPlayers[nextId].colorName})'s turn.`);
      }
    },
    [players, turnIdx, winnersOrder]
  );

  const handleRollDice = useCallback(() => {
    if (turnPhase !== "roll") return;
    setTurnPhase("rolling");

    rollTimerRef.current = setTimeout(() => {
      const rolled = 1 + Math.floor(Math.random() * 6);
      setDice(rolled);
      const nextStreak = rolled === 6 ? sixStreak + 1 : 0;

      if (nextStreak >= 3) {
        setSixStreak(0);
        const nextId = findNextActivePlayer(players, turnIdx);
        setTurnIdx(nextId);
        setTurnPhase("roll");
        setStatusLog(`${activePlayer.name} rolled three 6s — Turn skipped! ${players[nextId].name}'s turn.`);
        return;
      }

      setSixStreak(nextStreak);
      const moves = getLegalMoves(players, turnIdx, rolled);

      if (moves.length === 0) {
        const nextId = findNextActivePlayer(players, turnIdx);
        setStatusLog(`${activePlayer.name} rolled ${rolled} — No legal moves. Passing to ${players[nextId].name}.`);
        setTurnIdx(nextId);
        setSixStreak(0);
        setTurnPhase("roll");
        return;
      }

      setTurnPhase("move");
      if (activePlayer.isBot) {
        setStatusLog(`${activePlayer.name} rolled ${rolled}...`);
      } else if (moves.length === 1) {
        setStatusLog(`${activePlayer.name} rolled ${rolled} — Click glowing 3D pawn to move.`);
      } else {
        setStatusLog(`${activePlayer.name} rolled ${rolled} — Click any glowing 3D pawn.`);
      }
    }, 340);
  }, [turnPhase, sixStreak, players, turnIdx, activePlayer]);

  useEffect(() => {
    if (!activePlayer?.isBot) return;
    if (turnPhase === "roll") {
      botTimerRef.current = setTimeout(() => {
        handleRollDice();
      }, 480);
    } else if (turnPhase === "move") {
      botTimerRef.current = setTimeout(() => {
        const chosen = pickBotMove(players, turnIdx, legalMoves);
        if (chosen) {
          executeMove(chosen, dice);
        }
      }, 460);
    }
    return () => {
      if (botTimerRef.current) clearTimeout(botTimerRef.current);
    };
  }, [activePlayer, turnPhase, players, turnIdx, legalMoves, dice, handleRollDice, executeMove]);

  const renderedTokens = useMemo(() => {
    const groups = new Map();
    players.forEach((p) => {
      p.tokens.forEach((prog, tIdx) => {
        const pt = getTokenPoint(p.id, tIdx, prog);
        const key = `${Math.round(pt.x)}_${Math.round(pt.y)}`;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push({ player: p, tokenIdx: tIdx, prog, x: pt.x, y: pt.y });
      });
    });

    const items = [];
    groups.forEach((list) => {
      list.forEach((item, idx) => {
        let ox = 0;
        let oy = 0;
        if (list.length > 1) {
          const ang = (idx / list.length) * Math.PI * 2;
          ox = Math.cos(ang) * 8.5;
          oy = Math.sin(ang) * 8.5;
        }
        items.push({ ...item, dx: item.x + ox, dy: item.y + oy });
      });
    });
    return items;
  }, [players]);

  const legalByTokenIdx = useMemo(() => {
    const map = new Map();
    legalMoves.forEach((m) => map.set(m.tokenIdx, m));
    return map;
  }, [legalMoves]);

  // Clear arm backbone bars & base-to-start connectors for visual clarity
  const armBackbones = useMemo(() => {
    return Array.from({ length: SECTORS }, (_, s) => {
      const deg = s * 72;
      const rad = ((-90 + deg) * Math.PI) / 180;
      const ux = Math.cos(rad);
      const uy = Math.sin(rad);
      const vx = -uy;
      const vy = ux;
      const p = (r, w) => `${(400 + ux * r + vx * w).toFixed(1)},${(400 + uy * r + vy * w).toFixed(1)}`;

      const startCell = BOARD_GEO.ring[getStartTrackIndex(s)];
      const base = BOARD_GEO.bases[s];
      return {
        sector: s,
        deg,
        color: LUDO_COLORS[s],
        armPoly: `${p(122, -62)} ${p(388, -58)} ${p(388, 58)} ${p(122, 62)}`,
        homeSpineFrom: { x: 400 + ux * 336, y: 400 + uy * 336 },
        homeSpineTo: { x: 400 + ux * 96, y: 400 + uy * 96 },
        baseX: base.cx,
        baseY: base.cy,
        startX: startCell.x,
        startY: startCell.y
      };
    });
  }, []);

  const centerPentagonPoints = useMemo(() => {
    return Array.from({ length: SECTORS }, (_, s) => {
      const a1 = ((-90 + s * 72 - 36) * Math.PI) / 180;
      const a2 = ((-90 + s * 72 + 36) * Math.PI) / 180;
      const r = 86;
      const p1 = `${(400 + Math.cos(a1) * r).toFixed(1)},${(400 + Math.sin(a1) * r).toFixed(1)}`;
      const p2 = `${(400 + Math.cos(a2) * r).toFixed(1)},${(400 + Math.sin(a2) * r).toFixed(1)}`;
      return { sector: s, points: `400,400 ${p1} ${p2}`, color: LUDO_COLORS[s] };
    });
  }, []);

  return (
    <div className="ludo-arena">
      <div className="ludo-toolbar">
        <div className="ludo-player-picker" role="group" aria-label="Choose number of human players">
          <span className="ludo-picker-label mono">Players:</span>
          {[1, 2, 3, 4, 5].map((cnt) => (
            <button
              key={cnt}
              type="button"
              onClick={() => startNewGame(cnt)}
              className={`ludo-count-btn ${humanCount === cnt ? "ludo-count-btn--active" : ""}`}
            >
              {cnt} {cnt === 1 ? "Player" : "Players"}
              <small>{5 - cnt > 0 ? `+${5 - cnt} Bot${5 - cnt > 1 ? "s" : ""}` : "Full"}</small>
            </button>
          ))}
        </div>

        <Button variant="secondary" size="sm" onClick={() => startNewGame(humanCount)}>
          Restart Match
        </Button>
      </div>

      <div className="ludo-stage-grid">
        {/* Tilted 3D Tabletop Star Board + Standing 3D Ludo Pawns */}
        <div className="ludo-3d-stage">
          <div className="ludo-3d-tabletop">
            <svg
              viewBox="0 0 800 800"
              className="ludo-board-svg"
              role="img"
              aria-label="5-Player 3D Star Ludo Board"
            >
              <defs>
                <radialGradient id="ludoBoardGlow" cx="50%" cy="46%" r="54%">
                  <stop offset="0%" stopColor="#1e293b" />
                  <stop offset="70%" stopColor="#0f172a" />
                  <stop offset="100%" stopColor="#070b14" />
                </radialGradient>
              </defs>

              {/* Outer carved tabletop rim */}
              <circle
                cx="400"
                cy="400"
                r="392"
                fill="url(#ludoBoardGlow)"
                stroke="rgba(251, 191, 36, 0.42)"
                strokeWidth="5"
              />
              <circle
                cx="400"
                cy="400"
                r="376"
                fill="none"
                stroke="rgba(255, 255, 255, 0.08)"
                strokeWidth="1.5"
              />

              {/* 5 Star Arm Backbone Panels + Home Guide Lanes + Base-to-Start Guides */}
              {armBackbones.map((arm) => (
                <g key={`arm-${arm.sector}`}>
                  <polygon
                    points={arm.armPoly}
                    fill="rgba(15, 23, 42, 0.92)"
                    stroke={`${arm.color.hex}44`}
                    strokeWidth="2"
                  />
                  {/* Colored Home Lane Spine */}
                  <line
                    x1={arm.homeSpineFrom.x}
                    y1={arm.homeSpineFrom.y}
                    x2={arm.homeSpineTo.x}
                    y2={arm.homeSpineTo.y}
                    stroke={`${arm.color.hex}66`}
                    strokeWidth="18"
                    strokeLinecap="round"
                  />
                  {/* Base Yard -> Start Square exit connector */}
                  <line
                    x1={arm.baseX}
                    y1={arm.baseY}
                    x2={arm.startX}
                    y2={arm.startY}
                    stroke={arm.color.hex}
                    strokeWidth="4"
                    strokeDasharray="6 5"
                    opacity="0.7"
                  />
                </g>
              ))}

              {/* Continuous outer track guide path */}
              <polygon
                points={BOARD_GEO.ring.map((c) => `${c.x},${c.y}`).join(" ")}
                fill="none"
                stroke="rgba(255, 255, 255, 0.24)"
                strokeWidth="5"
                strokeLinejoin="round"
              />

              {/* 5 Colored Bases with Player Name tags */}
              {BOARD_GEO.bases.map((base) => {
                const col = LUDO_COLORS[base.sector];
                const player = players[base.sector];
                const isTurn = turnIdx === base.sector && turnPhase !== "over";
                return (
                  <g key={`base-${base.sector}`}>
                    <circle
                      cx={base.cx}
                      cy={base.cy}
                      r="58"
                      fill="#0b1222"
                      stroke={col.hex}
                      strokeWidth={isTurn ? "5" : "2.8"}
                    />
                    <circle
                      cx={base.cx}
                      cy={base.cy}
                      r="50"
                      fill={`${col.hex}24`}
                      stroke="rgba(255,255,255,0.16)"
                      strokeWidth="1"
                    />
                    {base.slots.map((slot, sIdx) => (
                      <circle
                        key={sIdx}
                        cx={slot.x}
                        cy={slot.y}
                        r="13"
                        fill="#060a14"
                        stroke={col.light}
                        strokeWidth="1.6"
                        opacity="0.85"
                      />
                    ))}
                    <rect
                      x={base.cx - 38}
                      y={base.cy + 42}
                      width="76"
                      height="18"
                      rx="9"
                      fill="#050811"
                      stroke={col.hex}
                      strokeWidth="1.5"
                    />
                    <text
                      x={base.cx}
                      y={base.cy + 54}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill="#f8fafc"
                    >
                      {player?.name || col.name}
                    </text>
                  </g>
                );
              })}

              {/* 65 Main Ring Square Tiles rotated along sector arm */}
              {BOARD_GEO.ring.map((cell) => {
                const startColor = cell.startFor !== null ? LUDO_COLORS[cell.startFor] : null;
                const turnColor =
                  cell.isHomeTurnTip !== undefined ? LUDO_COLORS[cell.isHomeTurnTip] : null;
                const fill = startColor
                  ? startColor.hex
                  : cell.isStar
                    ? "#fef3c7"
                    : "#f8fafc";
                const stroke = startColor
                  ? "#ffffff"
                  : turnColor
                    ? turnColor.hex
                    : cell.isStar
                      ? "#f59e0b"
                      : "#334155";
                const tileRot = cell.sector * 72;
                return (
                  <g key={`cell-${cell.index}`} transform={`translate(${cell.x}, ${cell.y})`}>
                    <rect
                      x="-14.5"
                      y="-14.5"
                      width="29"
                      height="29"
                      rx="6"
                      transform={`rotate(${tileRot})`}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth={startColor || turnColor ? "2.6" : "1.5"}
                    />
                    {startColor && (
                      <text
                        x="0"
                        y="4.5"
                        textAnchor="middle"
                        fontSize="13"
                        fill="#ffffff"
                        fontWeight="800"
                      >
                        ★
                      </text>
                    )}
                    {!startColor && cell.isStar && (
                      <text
                        x="0"
                        y="4.5"
                        textAnchor="middle"
                        fontSize="13"
                        fill="#d97706"
                        fontWeight="800"
                      >
                        ★
                      </text>
                    )}
                    {turnColor && (
                      <polygon
                        points="0,-7 6,4 -6,4"
                        transform={`rotate(${tileRot + 180})`}
                        fill={turnColor.hex}
                      />
                    )}
                  </g>
                );
              })}

              {/* 5 Colored Home Column Square Tiles */}
              {BOARD_GEO.homeColumns.map((colCells, sIdx) => {
                const col = LUDO_COLORS[sIdx];
                const tileRot = sIdx * 72;
                return colCells.map((hc) => (
                  <g
                    key={`home-${sIdx}-${hc.step}`}
                    transform={`translate(${hc.x}, ${hc.y}) rotate(${tileRot})`}
                  >
                    <rect
                      x="-13.5"
                      y="-13.5"
                      width="27"
                      height="27"
                      rx="6"
                      fill={col.hex}
                      stroke="#ffffff"
                      strokeWidth="1.8"
                    />
                  </g>
                ));
              })}

              {/* Center Victory Goal Pentagon */}
              {centerPentagonPoints.map((tri) => (
                <polygon
                  key={`goal-${tri.sector}`}
                  points={tri.points}
                  fill={tri.color.hex}
                  stroke="#0b1020"
                  strokeWidth="2.6"
                />
              ))}
              <circle cx="400" cy="400" r="24" fill="#090d18" stroke="#fbbf24" strokeWidth="3" />
              <text x="400" y="404.5" textAnchor="middle" fontSize="13" fill="#fef08a" fontWeight="800">
                WIN
              </text>
            </svg>

            {/* Upright 3D Sculpted Ludo Pawn Layer */}
            <div className="ludo-pawns-3d-layer">
              {renderedTokens.map(({ player, tokenIdx, prog, dx, dy }) => {
                const move =
                  player.id === turnIdx && !player.isBot ? legalByTokenIdx.get(tokenIdx) : null;
                const isMovable = Boolean(move) && turnPhase === "move";
                const isHomeDone = prog >= FINISH_PROGRESS;
                return (
                  <button
                    key={`pawn-${player.id}-${tokenIdx}`}
                    type="button"
                    disabled={!isMovable}
                    onClick={() => {
                      if (isMovable && move) executeMove(move, dice);
                    }}
                    className={[
                      "ludo-pawn-3d",
                      isMovable ? "ludo-pawn-3d--movable" : "",
                      isHomeDone ? "ludo-pawn-3d--home" : ""
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    style={{
                      left: `${(dx / 800) * 100}%`,
                      top: `${(dy / 800) * 100}%`,
                      "--pawn-color": player.hex,
                      "--pawn-light": player.light,
                      "--pawn-dark": player.dark
                    }}
                    aria-label={`${player.name} pawn ${tokenIdx + 1}`}
                  >
                    <span className="ludo-pawn-3d__shadow" />
                    {isMovable && <span className="ludo-pawn-3d__ring" />}
                    <span className="ludo-pawn-3d__base" />
                    <span className="ludo-pawn-3d__body" />
                    <span className="ludo-pawn-3d__head" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Dice, Turn Status & 5-Player Roster */}
        <aside className="ludo-sidebar">
          <div className="ludo-control-card" style={{ borderColor: `${activePlayer.hex}77` }}>
            <div className="ludo-turn-head">
              <span className="ludo-color-dot" style={{ background: activePlayer.hex }} />
              <div>
                <div className="ludo-turn-label mono">Current Turn</div>
                <strong>
                  {activePlayer.name} ({activePlayer.colorName})
                </strong>
              </div>
              <span className={`ludo-role-badge ${activePlayer.isBot ? "ludo-role-badge--bot" : ""}`}>
                {activePlayer.isBot ? "BOT" : "HUMAN"}
              </span>
            </div>

            <div className="ludo-dice-row">
              <DiceFace
                value={dice}
                rolling={turnPhase === "rolling"}
                colorHex={activePlayer.hex}
                onClick={handleRollDice}
                disabled={activePlayer.isBot || turnPhase !== "roll"}
              />
              <div className="ludo-dice-actions">
                <Button
                  size="sm"
                  disabled={activePlayer.isBot || turnPhase !== "roll"}
                  onClick={handleRollDice}
                >
                  {turnPhase === "rolling"
                    ? "Rolling..."
                    : activePlayer.isBot
                      ? "Bot Playing..."
                      : turnPhase === "move"
                        ? "Select Pawn"
                        : "Roll Dice"}
                </Button>
                <p className="ludo-status-text">{statusLog}</p>
              </div>
            </div>
          </div>

          <div className="ludo-roster">
            {players.map((p) => {
              const homeCount = p.tokens.filter((t) => t >= FINISH_PROGRESS).length;
              const isCurrent = p.id === turnIdx && turnPhase !== "over";
              return (
                <div
                  key={p.id}
                  className={`ludo-roster-row ${isCurrent ? "ludo-roster-row--active" : ""}`}
                  style={{ "--seat-color": p.hex }}
                >
                  <span className="ludo-color-dot" style={{ background: p.hex }} />
                  <div className="ludo-roster-meta">
                    <strong>{p.name}</strong>
                    <span>{p.colorName}</span>
                  </div>
                  <span className={`ludo-role-badge ${p.isBot ? "ludo-role-badge--bot" : ""}`}>
                    {p.isBot ? "BOT" : "HUMAN"}
                  </span>
                  <span className="ludo-score mono">
                    {p.finishedOrder ? `#${p.finishedOrder} WIN` : `${homeCount}/4`}
                  </span>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
