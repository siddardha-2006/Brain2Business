/**
 * Renders a thematic 3D interactive miniature sculpture representing each stage's puzzle:
 * - easy: 3D Emerald & Mint Jigsaw Cluster
 * - medium: 3D 6-Faced Rotating Rubik's Cube
 * - hard: 3D Obsidian & Crimson Chess King on Checkered Board Base
 * - bonus: 3D Gold Treasure Chest
 * - victory: 3D Tilted 5-Color Ludo Board & Crown Pawn
 */
export function ExpeditionNode3D({ stageKey, locked, completed }) {
  return (
    <div
      className={`b2b-3d-node ${locked ? "b2b-3d-node--locked" : ""} ${
        completed ? "b2b-3d-node--done" : ""
      }`}
    >
      {stageKey === "easy" && (
        <div className="b2b-3d-jigsaw" aria-hidden="true">
          <div className="b2b-3d-jigsaw__grid">
            <span className="b2b-3d-jigsaw__piece b2b-3d-jigsaw__piece--a" />
            <span className="b2b-3d-jigsaw__piece b2b-3d-jigsaw__piece--b" />
            <span className="b2b-3d-jigsaw__piece b2b-3d-jigsaw__piece--c" />
            <span className="b2b-3d-jigsaw__piece b2b-3d-jigsaw__piece--d" />
          </div>
          <span className="b2b-3d-jigsaw__knob b2b-3d-jigsaw__knob--1" />
          <span className="b2b-3d-jigsaw__knob b2b-3d-jigsaw__knob--2" />
        </div>
      )}

      {stageKey === "medium" && (
        <div className="b2b-3d-rubik-scene" aria-hidden="true">
          <div className="b2b-3d-rubik">
            <div className="b2b-rubik-face b2b-rubik-face--front" />
            <div className="b2b-rubik-face b2b-rubik-face--back" />
            <div className="b2b-rubik-face b2b-rubik-face--right" />
            <div className="b2b-rubik-face b2b-rubik-face--left" />
            <div className="b2b-rubik-face b2b-rubik-face--top" />
            <div className="b2b-rubik-face b2b-rubik-face--bottom" />
          </div>
        </div>
      )}

      {stageKey === "hard" && (
        <div className="b2b-3d-chess" aria-hidden="true">
          <div className="b2b-3d-chess__board">
            <span className="b2b-sq b2b-sq--dark" />
            <span className="b2b-sq b2b-sq--light" />
            <span className="b2b-sq b2b-sq--light" />
            <span className="b2b-sq b2b-sq--dark" />
          </div>
          <div className="b2b-3d-chess__king">
            <svg viewBox="0 0 64 78" width="54" height="66" fill="none">
              <defs>
                <linearGradient id="chessGoldKing" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#fef08a" />
                  <stop offset="45%" stopColor="#f59e0b" />
                  <stop offset="100%" stopColor="#9f1239" />
                </linearGradient>
              </defs>
              <path d="M32 6V16M27 11H37" stroke="#fde68a" strokeWidth="4" strokeLinecap="round" />
              <path
                d="M22 22C22 17 42 17 42 22L38 35H26L22 22Z"
                fill="url(#chessGoldKing)"
                stroke="#fff1f2"
                strokeWidth="1.8"
              />
              <path
                d="M25 36H39L43 56H21L25 36Z"
                fill="url(#chessGoldKing)"
                stroke="#fda4af"
                strokeWidth="1.6"
              />
              <rect x="16" y="57" width="32" height="7" rx="3" fill="#be123c" stroke="#fda4af" strokeWidth="1.5" />
              <rect x="12" y="65" width="40" height="8" rx="4" fill="#881337" stroke="#f59e0b" strokeWidth="1.5" />
            </svg>
          </div>
        </div>
      )}

      {stageKey === "bonus" && (
        <div className="b2b-3d-chest" aria-hidden="true">
          <img
            src={locked ? "/assets/chest-locked.png" : "/assets/chest-unlocked.png"}
            alt=""
            className="b2b-3d-chest__img"
            draggable={false}
          />
        </div>
      )}

      {stageKey === "victory" && (
        <div className="b2b-3d-ludo" aria-hidden="true">
          <div className="b2b-3d-ludo__board">
            <span className="b2b-ludo-zone b2b-ludo-zone--r" />
            <span className="b2b-ludo-zone b2b-ludo-zone--g" />
            <span className="b2b-ludo-zone b2b-ludo-zone--y" />
            <span className="b2b-ludo-zone b2b-ludo-zone--b" />
            <span className="b2b-ludo-center" />
          </div>
          <div className="b2b-3d-ludo__crown">♛</div>
        </div>
      )}

      {locked && (
        <div className="b2b-3d-lock-crest" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
            <rect x="4" y="11" width="16" height="10" rx="2.5" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
        </div>
      )}
    </div>
  );
}
