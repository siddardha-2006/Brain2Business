/**
 * Deterministic 32-bit FNV-1a hash for seeding per-team shuffles.
 */
function hashSeed(input) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Mulberry32 deterministic PRNG returning values in [0, 1).
 */
function createSeededRng(seedInt) {
  let state = seedInt || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns a new array with the exact same questions shuffled uniquely per (teamId, stage).
 * Deterministic for a given team + stage so piece/question indices stay stable across refreshes.
 */
export function shuffleQuestionsForTeam(questions, teamId, stage) {
  if (!Array.isArray(questions) || questions.length <= 1) {
    return Array.isArray(questions) ? [...questions] : [];
  }

  const copy = [...questions];
  const seed = hashSeed(`${String(teamId)}:${String(stage)}`);
  const rng = createSeededRng(seed);

  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}
