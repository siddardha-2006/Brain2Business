export const LUDO_COLORS = [
  { id: 0, name: "Crimson", hex: "#ef4444", light: "#fca5a5", dark: "#991b1b" },
  { id: 1, name: "Cobalt", hex: "#3b82f6", light: "#93c5fd", dark: "#1e40af" },
  { id: 2, name: "Amber", hex: "#f59e0b", light: "#fde68a", dark: "#92400e" },
  { id: 3, name: "Violet", hex: "#a855f7", light: "#d8b4fe", dark: "#581c87" },
  { id: 4, name: "Emerald", hex: "#10b981", light: "#6ee7b7", dark: "#065f46" }
];

export const SECTORS = 5;
export const CELLS_PER_SECTOR = 13;
export const RING_LENGTH = SECTORS * CELLS_PER_SECTOR; // 65
export const HOME_STRETCH_LEN = 5;
export const FINISH_PROGRESS = 69; // 0..63 on ring (64 steps from start to tip), 64..68 home stretch, 69 finished
export const TOKENS_PER_PLAYER = 4;

const CENTER = 400;

function polarVec(deg) {
  const rad = (deg * Math.PI) / 180;
  return { x: Math.cos(rad), y: Math.sin(rad) };
}

function makeBoardGeometry() {
  const ring = [];
  const homeColumns = [];
  const bases = [];
  const goalSpots = [];

  const armRadiiOut = [168, 210, 252, 294, 336];
  const armRadiiIn = [336, 294, 252, 210, 168];
  const homeRadii = [308, 264, 220, 176, 132];
  const laneW = 38;

  const armPoint = (sector, r, w) => {
    const angle = -90 + sector * 72;
    const u = polarVec(angle);
    const v = { x: -u.y, y: u.x };
    return {
      x: Number((CENTER + u.x * r + v.x * w).toFixed(1)),
      y: Number((CENTER + u.y * r + v.y * w).toFixed(1))
    };
  };

  for (let s = 0; s < SECTORS; s++) {
    // Outgoing left lane (5 cells: local 0..4)
    for (let i = 0; i < armRadiiOut.length; i++) {
      const pt = armPoint(s, armRadiiOut[i], -laneW);
      ring.push({
        index: ring.length,
        sector: s,
        localIdx: i,
        x: pt.x,
        y: pt.y,
        isStar: i === 2,
        startFor: null
      });
    }

    // Arm tip (local 5)
    const tip = armPoint(s, 364, 0);
    ring.push({
      index: ring.length,
      sector: s,
      localIdx: 5,
      x: tip.x,
      y: tip.y,
      isStar: false,
      startFor: null,
      isHomeTurnTip: s
    });

    // Incoming right lane (5 cells: local 6..10); local 7 is start square for sector s
    for (let i = 0; i < armRadiiIn.length; i++) {
      const localIdx = 6 + i;
      const pt = armPoint(s, armRadiiIn[i], laneW);
      ring.push({
        index: ring.length,
        sector: s,
        localIdx,
        x: pt.x,
        y: pt.y,
        isStar: localIdx === 7,
        startFor: localIdx === 7 ? s : null
      });
    }

    // Two connector bridge cells (local 11..12) to next sector's outgoing lane
    const pStart = armPoint(s, armRadiiIn[4], laneW);
    const nextSector = (s + 1) % SECTORS;
    const pEnd = armPoint(nextSector, armRadiiOut[0], -laneW);
    for (let b = 1; b <= 2; b++) {
      const t = b / 3;
      ring.push({
        index: ring.length,
        sector: s,
        localIdx: 10 + b,
        x: Number((pStart.x + (pEnd.x - pStart.x) * t).toFixed(1)),
        y: Number((pStart.y + (pEnd.y - pStart.y) * t).toFixed(1)),
        isStar: false,
        startFor: null
      });
    }

    // 5 Home Column cells down center spine of sector s
    homeColumns.push(
      homeRadii.map((r, hIdx) => ({
        ...armPoint(s, r, 0),
        sector: s,
        step: hIdx
      }))
    );

    // Base Yard center in the pocket between arm s and arm (s+1)
    const pocketAngle = -90 + s * 72 + 36;
    const pu = polarVec(pocketAngle);
    const baseCx = Number((CENTER + pu.x * 268).toFixed(1));
    const baseCy = Number((CENTER + pu.y * 268).toFixed(1));
    const offsets = [
      [-18, -18],
      [18, -18],
      [-18, 18],
      [18, 18]
    ];
    bases.push({
      sector: s,
      cx: baseCx,
      cy: baseCy,
      slots: offsets.map(([ox, oy]) => ({
        x: Number((baseCx + ox).toFixed(1)),
        y: Number((baseCy + oy).toFixed(1))
      }))
    });

    // Goal resting spot inside center pentagon
    const gu = polarVec(-90 + s * 72);
    goalSpots.push({
      x: Number((CENTER + gu.x * 42).toFixed(1)),
      y: Number((CENTER + gu.y * 42).toFixed(1))
    });
  }

  return { ring, homeColumns, bases, goalSpots };
}

export const BOARD_GEO = makeBoardGeometry();

export function getStartTrackIndex(playerId) {
  return (playerId * CELLS_PER_SECTOR + 7) % RING_LENGTH;
}

export function getRingIndexForProgress(playerId, progress) {
  if (progress < 0 || progress > 63) return null;
  return (getStartTrackIndex(playerId) + progress) % RING_LENGTH;
}

export function getTokenPoint(playerId, tokenIdx, progress) {
  if (progress < 0) {
    return BOARD_GEO.bases[playerId].slots[tokenIdx];
  }
  if (progress <= 63) {
    const idx = getRingIndexForProgress(playerId, progress);
    return BOARD_GEO.ring[idx];
  }
  if (progress < FINISH_PROGRESS) {
    return BOARD_GEO.homeColumns[playerId][progress - 64];
  }
  return BOARD_GEO.goalSpots[playerId];
}

export function createInitialPlayers(humanCount = 1) {
  const clampedHumans = Math.max(1, Math.min(SECTORS, Number(humanCount) || 1));
  return LUDO_COLORS.map((color, idx) => ({
    id: idx,
    name: idx < clampedHumans ? `Player ${idx + 1}` : `Bot ${idx + 1 - clampedHumans}`,
    colorName: color.name,
    hex: color.hex,
    light: color.light,
    dark: color.dark,
    isBot: idx >= clampedHumans,
    tokens: [-1, -1, -1, -1],
    finishedOrder: null
  }));
}

export function getLegalMoves(players, playerId, dice) {
  const player = players[playerId];
  if (!player || dice < 1 || dice > 6) return [];

  const moves = [];
  player.tokens.forEach((prog, tokenIdx) => {
    if (prog >= FINISH_PROGRESS) return;

    if (prog < 0) {
      if (dice === 6) {
        moves.push({
          tokenIdx,
          from: -1,
          to: 0,
          entersPlay: true,
          reachesHome: false,
          captures: findCapturesAt(players, playerId, 0)
        });
      }
      return;
    }

    const next = prog + dice;
    if (next <= FINISH_PROGRESS) {
      moves.push({
        tokenIdx,
        from: prog,
        to: next,
        entersPlay: false,
        reachesHome: next === FINISH_PROGRESS,
        captures: next <= 63 ? findCapturesAt(players, playerId, next) : []
      });
    }
  });

  return moves;
}

function findCapturesAt(players, moverId, progress) {
  const targetRingIdx = getRingIndexForProgress(moverId, progress);
  if (targetRingIdx === null) return [];
  if (BOARD_GEO.ring[targetRingIdx]?.isStar) return [];

  const victims = [];
  for (const p of players) {
    if (p.id === moverId) continue;
    p.tokens.forEach((tokProg, tokIdx) => {
      if (tokProg >= 0 && tokProg <= 63) {
        if (getRingIndexForProgress(p.id, tokProg) === targetRingIdx) {
          victims.push({ playerId: p.id, tokenIdx: tokIdx });
        }
      }
    });
  }
  return victims;
}

export function applyLudoMove(players, playerId, move, winnersOrder) {
  const nextPlayers = players.map((p) => ({
    ...p,
    tokens: [...p.tokens]
  }));

  nextPlayers[playerId].tokens[move.tokenIdx] = move.to;

  for (const v of move.captures || []) {
    nextPlayers[v.playerId].tokens[v.tokenIdx] = -1;
  }

  let nextWinners = [...winnersOrder];
  const nowFinished = nextPlayers[playerId].tokens.every((t) => t >= FINISH_PROGRESS);
  if (nowFinished && !nextWinners.includes(playerId)) {
    nextWinners.push(playerId);
    nextPlayers[playerId].finishedOrder = nextWinners.length;
  }

  return { players: nextPlayers, winnersOrder: nextWinners };
}

export function pickBotMove(players, playerId, legalMoves) {
  if (legalMoves.length <= 1) return legalMoves[0] || null;

  let best = legalMoves[0];
  let bestScore = -Infinity;

  for (const m of legalMoves) {
    let score = 0;
    if (m.captures.length > 0) score += 120 * m.captures.length;
    if (m.reachesHome) score += 110;
    if (m.entersPlay) score += 85;
    if (m.to >= 64 && m.from <= 63) score += 70; // enters safe home stretch
    if (m.to <= 63) {
      const targetRing = getRingIndexForProgress(playerId, m.to);
      if (BOARD_GEO.ring[targetRing]?.isStar) score += 35;
    }
    score += m.to * 0.5 + Math.random() * 6;

    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

export function findNextActivePlayer(players, currentId) {
  for (let offset = 1; offset <= SECTORS; offset++) {
    const candidate = (currentId + offset) % SECTORS;
    const p = players[candidate];
    if (p && !p.tokens.every((t) => t >= FINISH_PROGRESS)) {
      return candidate;
    }
  }
  return currentId;
}
