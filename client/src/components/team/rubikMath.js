/**
 * Pure 4x4 column-major matrix helpers & 6-move Rubik's Cube state engine.
 */

export const SCRAMBLE_MOVES = [
  { axis: "x", layer: 1, angle: 90 },
  { axis: "y", layer: -1, angle: -90 },
  { axis: "z", layer: 1, angle: 90 },
  { axis: "x", layer: -1, angle: -90 },
  { axis: "y", layer: 1, angle: 90 },
  { axis: "z", layer: -1, angle: -90 },
  { axis: "x", layer: 0, angle: 90 },
  { axis: "y", layer: 0, angle: -90 },
  { axis: "z", layer: 1, angle: -90 }
];

export const SOLVE_MOVES = [...SCRAMBLE_MOVES]
  .reverse()
  .map((m) => ({ ...m, angle: -m.angle }));

export function identityMat4() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

// Column-major 4x4 multiplication (a * b)
export function mulMat4(a, b) {
  const out = new Array(16);
  for (let col = 0; col < 4; col += 1) {
    for (let row = 0; row < 4; row += 1) {
      out[col * 4 + row] =
        a[0 * 4 + row] * b[col * 4 + 0] +
        a[1 * 4 + row] * b[col * 4 + 1] +
        a[2 * 4 + row] * b[col * 4 + 2] +
        a[3 * 4 + row] * b[col * 4 + 3];
    }
  }
  return out;
}

export function translationMat4(tx, ty, tz) {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, tx, ty, tz, 1];
}

export function rotationMat4(axis, deg) {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);

  if (axis === "x") {
    return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1];
  }
  if (axis === "y") {
    return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
  }
  return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

export function toCssMatrix3d(m) {
  return `matrix3d(${m.map((v) => (Math.abs(v) < 1e-6 ? 0 : Number(v.toFixed(5)))).join(",")})`;
}

export function rotateLogicalPos(pos, axis, deg) {
  const rad = (deg * Math.PI) / 180;
  const c = Math.round(Math.cos(rad));
  const s = Math.round(Math.sin(rad));
  const { x, y, z } = pos;

  if (axis === "x") {
    return { x, y: y * c - z * s, z: y * s + z * c };
  }
  if (axis === "y") {
    return { x: x * c + z * s, y, z: -x * s + z * c };
  }
  return { x: x * c - y * s, y: x * s + y * c, z };
}

export function createSolvedCubies() {
  const cubies = [];
  let id = 0;
  for (let x = -1; x <= 1; x += 1) {
    for (let y = -1; y <= 1; y += 1) {
      for (let z = -1; z <= 1; z += 1) {
        cubies.push({
          id: id++,
          initPos: { x, y, z },
          pos: { x, y, z },
          rot: identityMat4()
        });
      }
    }
  }
  return cubies;
}

export function applyMoveToCubies(cubies, move) {
  const r = rotationMat4(move.axis, move.angle);
  return cubies.map((c) => {
    if (c.pos[move.axis] !== move.layer) return c;
    return {
      ...c,
      pos: rotateLogicalPos(c.pos, move.axis, move.angle),
      rot: mulMat4(r, c.rot)
    };
  });
}

export function buildCubeStateAtSolvedSteps(solvedSteps = 0) {
  let state = createSolvedCubies();
  for (const move of SCRAMBLE_MOVES) {
    state = applyMoveToCubies(state, move);
  }
  const steps = Math.max(0, Math.min(SOLVE_MOVES.length, solvedSteps));
  for (let i = 0; i < steps; i += 1) {
    state = applyMoveToCubies(state, SOLVE_MOVES[i]);
  }
  return state;
}
