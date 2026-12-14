const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

export function squareToCoords(sq) {
  const col = FILES.indexOf(sq[0]);
  const rank = Number(sq[1]);
  return { row: 8 - rank, col };
}

export function coordsToSquare(row, col) {
  return `${FILES[col]}${8 - row}`;
}

export const INITIAL_PIECES = [
  // Black back rank & pieces
  { id: "bR-a8", color: "b", type: "R", square: "a8" },
  { id: "bB-c8", color: "b", type: "B", square: "c8" },
  { id: "bQ-d8", color: "b", type: "Q", square: "d8" },
  { id: "bR-f8", color: "b", type: "R", square: "f8" },
  { id: "bK-g8", color: "b", type: "K", square: "g8" },
  { id: "bB-e7", color: "b", type: "B", square: "e7" },
  { id: "bN-c6", color: "b", type: "N", square: "c6" },
  { id: "bN-f6", color: "b", type: "N", square: "f6" },
  // Black pawns
  { id: "bP-a7", color: "b", type: "P", square: "a7" },
  { id: "bP-b7", color: "b", type: "P", square: "b7" },
  { id: "bP-c7", color: "b", type: "P", square: "c7" },
  { id: "bP-d6", color: "b", type: "P", square: "d6" },
  { id: "bP-e6", color: "b", type: "P", square: "e6" },
  { id: "bP-f7", color: "b", type: "P", square: "f7" },
  { id: "bP-g7", color: "b", type: "P", square: "g7" },
  { id: "bP-h7", color: "b", type: "P", square: "h7" },

  // White back rank & attacking pieces
  { id: "wR-a1", color: "w", type: "R", square: "a1" },
  { id: "wB-c1", color: "w", type: "B", square: "c1" },
  { id: "wQ-d1", color: "w", type: "Q", square: "d1" },
  { id: "wR-e1", color: "w", type: "R", square: "e1" },
  { id: "wK-g1", color: "w", type: "K", square: "g1" },
  { id: "wB-d3", color: "w", type: "B", square: "d3" },
  { id: "wN-c3", color: "w", type: "N", square: "c3" },
  { id: "wN-f3", color: "w", type: "N", square: "f3" },
  // White pawns
  { id: "wP-a2", color: "w", type: "P", square: "a2" },
  { id: "wP-b2", color: "w", type: "P", square: "b2" },
  { id: "wP-c2", color: "w", type: "P", square: "c2" },
  { id: "wP-e4", color: "w", type: "P", square: "e4" },
  { id: "wP-f2", color: "w", type: "P", square: "f2" },
  { id: "wP-g2", color: "w", type: "P", square: "g2" },
  { id: "wP-h2", color: "w", type: "P", square: "h2" }
];

/**
 * Choreographed 9-turn Grandmaster Greek Gift Checkmate sequence.
 * Every solved question in Stage 3 executes one full tactical turn;
 * Turn 9 delivers 9. Qg7# Checkmate and opens the Bonus Portal.
 */
export const CHESS_TURNS = [
  {
    step: 1,
    pieceType: "P",
    title: "Center Thrust",
    whiteMove: { from: "e4", to: "e5", notation: "1. e5!", capture: false, check: false },
    blackReply: { from: "f6", to: "d7", notation: "1... Nfd7", capture: false }
  },
  {
    step: 2,
    pieceType: "B",
    title: "Greek Gift Sacrifice",
    whiteMove: { from: "d3", to: "h7", notation: "2. Bxh7+!", capture: true, check: true },
    blackReply: { from: "g8", to: "h7", notation: "2... Kxh7", capture: true }
  },
  {
    step: 3,
    pieceType: "N",
    title: "Knight Breach",
    whiteMove: { from: "f3", to: "g5", notation: "3. Ng5+!", capture: false, check: true },
    blackReply: { from: "e7", to: "g5", notation: "3... Bxg5", capture: true }
  },
  {
    step: 4,
    pieceType: "B",
    title: "Pin Reclaim",
    whiteMove: { from: "c1", to: "g5", notation: "4. Bxg5", capture: true, check: false },
    blackReply: { from: "d7", to: "b6", notation: "4... Nb6", capture: false }
  },
  {
    step: 5,
    pieceType: "Q",
    title: "Queen Infiltration",
    whiteMove: { from: "d1", to: "h5", notation: "5. Qh5+!", capture: false, check: true },
    blackReply: { from: "h7", to: "g8", notation: "5... Kg8", capture: false }
  },
  {
    step: 6,
    pieceType: "B",
    title: "Obsidian Spear",
    whiteMove: { from: "g5", to: "f6", notation: "6. Bf6!", capture: false, check: false },
    blackReply: { from: "g7", to: "f6", notation: "6... gxf6", capture: true }
  },
  {
    step: 7,
    pieceType: "P",
    title: "Execution Wedge",
    whiteMove: { from: "e5", to: "f6", notation: "7. exf6!", capture: true, check: false },
    blackReply: { from: "e6", to: "e5", notation: "7... e5", capture: false }
  },
  {
    step: 8,
    pieceType: "Q",
    title: "Mating Net",
    whiteMove: { from: "h5", to: "h6", notation: "8. Qh6!", capture: false, check: false },
    blackReply: { from: "g8", to: "h8", notation: "8... Kh8", capture: false }
  },
  {
    step: 9,
    pieceType: "Q",
    title: "Final Checkmate",
    whiteMove: {
      from: "h6",
      to: "g7",
      notation: "9. Qg7#",
      capture: false,
      check: true,
      checkmate: true
    },
    blackReply: null
  }
];

function applySingleMove(boardMap, move) {
  if (!move) return null;
  const moving = boardMap.get(move.from);
  if (!moving) {
    throw new Error(`Illegal chess engine move: no piece on ${move.from} (${move.notation})`);
  }
  const captured = boardMap.get(move.to) || null;
  boardMap.delete(move.from);
  boardMap.set(move.to, { ...moving, square: move.to });
  return { movingId: moving.id, capturedId: captured?.id || null, move };
}

export function buildChessStateAtStep(targetStep, includeLastBlackReply = true) {
  const clamped = Math.max(0, Math.min(CHESS_TURNS.length, Number(targetStep) || 0));
  const boardMap = new Map();
  for (const p of INITIAL_PIECES) {
    boardMap.set(p.square, { ...p });
  }

  let lastHighlight = null;
  const history = [];
  let activeCheck = false;

  for (let i = 0; i < clamped; i++) {
    const turn = CHESS_TURNS[i];
    const isLatestTurn = i === clamped - 1;
    applySingleMove(boardMap, turn.whiteMove);
    lastHighlight = {
      from: turn.whiteMove.from,
      to: turn.whiteMove.to,
      notation: turn.whiteMove.notation,
      check: Boolean(turn.whiteMove.check),
      checkmate: Boolean(turn.whiteMove.checkmate)
    };
    activeCheck = Boolean(turn.whiteMove.check);
    let label = turn.whiteMove.notation;

    if (turn.blackReply && (!isLatestTurn || includeLastBlackReply)) {
      applySingleMove(boardMap, turn.blackReply);
      lastHighlight = {
        from: turn.blackReply.from,
        to: turn.blackReply.to,
        notation: `${turn.whiteMove.notation} ${turn.blackReply.notation}`,
        check: false,
        checkmate: false
      };
      activeCheck = false;
      label = `${turn.whiteMove.notation} ${turn.blackReply.notation.replace(/^\d+\.\.\.\s*/, "")}`;
    }
    history.push({ step: turn.step, label, pieceType: turn.pieceType, title: turn.title });
  }

  const pieces = Array.from(boardMap.values()).map((p) => {
    const { row, col } = squareToCoords(p.square);
    return { ...p, row, col };
  });

  const blackKing = pieces.find((p) => p.color === "b" && p.type === "K");
  const isCheckmate = clamped >= CHESS_TURNS.length;

  return {
    step: clamped,
    pieces,
    lastHighlight,
    checkSquare: activeCheck || isCheckmate ? blackKing?.square || "g8" : null,
    isCheckmate,
    history,
    nextTurn: clamped < CHESS_TURNS.length ? CHESS_TURNS[clamped] : null
  };
}
