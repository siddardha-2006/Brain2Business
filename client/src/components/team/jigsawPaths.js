const CELL = 200;
const CORNER_R = 16;

// Internal seam directions (+1 = tab outward along piece's normal, -1 = socket inward)
// Vertical seams between columns: vSeam[row][col] for seam right of (row, col)
const V_SEAMS = [
  [1, -1],
  [-1, 1],
  [1, -1]
];

// Horizontal seams between rows: hSeam[row][col] for seam below (row, col)
const H_SEAMS = [
  [-1, 1, -1],
  [1, -1, 1]
];

function appendEdge(parts, x1, y1, x2, y2, tab, trimStart = 0, trimEnd = 0) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const tx = dx / len;
  const ty = dy / len;
  // Clockwise outward normal: (ty, -tx)
  const nx = ty;
  const ny = -tx;

  const sx = x1 + tx * trimStart;
  const sy = y1 + ty * trimStart;
  const ex = x2 - tx * trimEnd;
  const ey = y2 - ty * trimEnd;

  if (tab === 0) {
    parts.push(`L ${ex.toFixed(2)} ${ey.toFixed(2)}`);
    return;
  }

  const pt = (u, v) => {
    const px = x1 + tx * (len * u) + nx * (len * v * tab);
    const py = y1 + ty * (len * u) + ny * (len * v * tab);
    return `${px.toFixed(2)} ${py.toFixed(2)}`;
  };

  // Symmetric interlocking jigsaw tab/slot curve
  parts.push(`L ${pt(0.36, 0)}`);
  parts.push(`C ${pt(0.41, 0)}, ${pt(0.33, 0.16)}, ${pt(0.5, 0.16)}`);
  parts.push(`C ${pt(0.67, 0.16)}, ${pt(0.59, 0)}, ${pt(0.64, 0)}`);
  parts.push(`L ${ex.toFixed(2)} ${ey.toFixed(2)}`);
  void sx;
  void sy;
}

/**
 * Generates exact interlocking SVG path & center coordinates for each of the 9 pieces (index 0..8).
 */
export function buildJigsawPieces() {
  const pieces = [];

  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const x0 = col * CELL;
      const y0 = row * CELL;
      const x1 = x0 + CELL;
      const y1 = y0 + CELL;

      const topTab = row === 0 ? 0 : -H_SEAMS[row - 1][col];
      const rightTab = col === 2 ? 0 : V_SEAMS[row][col];
      const bottomTab = row === 2 ? 0 : H_SEAMS[row][col];
      const leftTab = col === 0 ? 0 : -V_SEAMS[row][col - 1];

      const topLeftRound = row === 0 && col === 0 ? CORNER_R : 0;
      const topRightRound = row === 0 && col === 2 ? CORNER_R : 0;
      const bottomRightRound = row === 2 && col === 2 ? CORNER_R : 0;
      const bottomLeftRound = row === 2 && col === 0 ? CORNER_R : 0;

      const parts = [`M ${(x0 + topLeftRound).toFixed(2)} ${y0.toFixed(2)}`];

      // Top edge (left -> right)
      appendEdge(parts, x0, y0, x1, y0, topTab, topLeftRound, topRightRound);
      if (topRightRound) {
        parts.push(`Q ${x1.toFixed(2)} ${y0.toFixed(2)} ${x1.toFixed(2)} ${(y0 + topRightRound).toFixed(2)}`);
      }

      // Right edge (top -> bottom)
      appendEdge(parts, x1, y0, x1, y1, rightTab, topRightRound, bottomRightRound);
      if (bottomRightRound) {
        parts.push(`Q ${x1.toFixed(2)} ${y1.toFixed(2)} ${(x1 - bottomRightRound).toFixed(2)} ${y1.toFixed(2)}`);
      }

      // Bottom edge (right -> left)
      appendEdge(parts, x1, y1, x0, y1, bottomTab, bottomRightRound, bottomLeftRound);
      if (bottomLeftRound) {
        parts.push(`Q ${x0.toFixed(2)} ${y1.toFixed(2)} ${x0.toFixed(2)} ${(y1 - bottomLeftRound).toFixed(2)}`);
      }

      // Left edge (bottom -> top)
      appendEdge(parts, x0, y1, x0, y0, leftTab, bottomLeftRound, topLeftRound);
      if (topLeftRound) {
        parts.push(`Q ${x0.toFixed(2)} ${y0.toFixed(2)} ${(x0 + topLeftRound).toFixed(2)} ${y0.toFixed(2)}`);
      }

      parts.push("Z");

      pieces.push({
        index: row * 3 + col,
        row,
        col,
        path: parts.join(" "),
        cx: x0 + CELL / 2,
        cy: y0 + CELL / 2
      });
    }
  }

  return pieces;
}

export const JIGSAW_PIECES = buildJigsawPieces();
