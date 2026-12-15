import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { SafeImage } from "../common/SafeImage.jsx";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";

const CEO_PAIRS = [
  {
    pairId: "infosys",
    company: "Infosys",
    ceoName: "Salil Parekh",
    ceoRole: "MD & CEO",
    photoUrl: "/assets/ceos/salil-parekh.png",
    brandBg: "linear-gradient(145deg, #0ea5e9, #1d4ed8)"
  },
  {
    pairId: "tcs",
    company: "TCS",
    ceoName: "K. Krithivasan",
    ceoRole: "MD & CEO",
    photoUrl: "/assets/ceos/k-krithivasan.png",
    brandBg: "linear-gradient(145deg, #6366f1, #1e1b4b)"
  },
  {
    pairId: "hcltech",
    company: "HCLTech",
    ceoName: "C. Vijayakumar",
    ceoRole: "MD & CEO",
    photoUrl: "/assets/ceos/c-vijayakumar.png",
    brandBg: "linear-gradient(145deg, #7c3aed, #0f172a)"
  },
  {
    pairId: "wipro",
    company: "Wipro",
    ceoName: "Srini Pallia",
    ceoRole: "MD & CEO",
    photoUrl: "/assets/ceos/srini-pallia.png",
    brandBg: "linear-gradient(145deg, #ec4899, #4c1d95)"
  },
  {
    pairId: "netflix",
    company: "Netflix",
    ceoName: "Ted Sarandos",
    ceoRole: "Co-CEO",
    photoUrl: "/assets/ceos/ted-sarandos.png",
    brandBg: "linear-gradient(145deg, #e50914, #450a0a)"
  },
  {
    pairId: "amazon",
    company: "Amazon",
    ceoName: "Andy Jassy",
    ceoRole: "President & CEO",
    photoUrl: "/assets/ceos/andy-jassy.png",
    brandBg: "linear-gradient(145deg, #f59e0b, #1e293b)"
  }
];

function CompanyLogoEmblem({ pairId }) {
  switch (pairId) {
    case "infosys":
      return (
        <svg viewBox="0 0 120 56" className="ceo-logo-svg" aria-hidden="true">
          <rect x="4" y="8" width="112" height="40" rx="10" fill="#007cc3" />
          <text x="60" y="34" textAnchor="middle" fill="#ffffff" fontFamily="Space Grotesk, sans-serif" fontWeight="700" fontSize="20" letterSpacing="-0.5">
            Infosys
          </text>
        </svg>
      );
    case "tcs":
      return (
        <svg viewBox="0 0 120 56" className="ceo-logo-svg" aria-hidden="true">
          <rect x="4" y="8" width="112" height="40" rx="10" fill="#1e293b" stroke="#60a5fa" strokeWidth="1.5" />
          <circle cx="26" cy="28" r="10" fill="#ec4899" opacity="0.9" />
          <circle cx="34" cy="28" r="10" fill="#38bdf8" opacity="0.82" />
          <text x="74" y="34" textAnchor="middle" fill="#ffffff" fontFamily="Space Grotesk, sans-serif" fontWeight="800" fontSize="20" letterSpacing="1">
            TCS
          </text>
        </svg>
      );
    case "hcltech":
      return (
        <svg viewBox="0 0 120 56" className="ceo-logo-svg" aria-hidden="true">
          <rect x="4" y="8" width="112" height="40" rx="10" fill="#2e1065" stroke="#a78bfa" strokeWidth="1.5" />
          <path d="M16 40L28 16H36L24 40H16Z" fill="#38bdf8" />
          <text x="70" y="33" textAnchor="middle" fill="#ffffff" fontFamily="Space Grotesk, sans-serif" fontWeight="700" fontSize="15.5">
            HCLTech
          </text>
        </svg>
      );
    case "wipro":
      return (
        <svg viewBox="0 0 120 56" className="ceo-logo-svg" aria-hidden="true">
          <rect x="4" y="8" width="112" height="40" rx="10" fill="#0f172a" stroke="#f472b6" strokeWidth="1.5" />
          <circle cx="24" cy="22" r="4" fill="#38bdf8" />
          <circle cx="34" cy="22" r="4" fill="#a855f7" />
          <circle cx="24" cy="34" r="4" fill="#34d399" />
          <circle cx="34" cy="34" r="4" fill="#fbbf24" />
          <text x="76" y="33" textAnchor="middle" fill="#ffffff" fontFamily="Space Grotesk, sans-serif" fontWeight="700" fontSize="17">
            wipro
          </text>
        </svg>
      );
    case "netflix":
      return (
        <svg viewBox="0 0 120 56" className="ceo-logo-svg" aria-hidden="true">
          <rect x="4" y="8" width="112" height="40" rx="10" fill="#141414" stroke="#ef4444" strokeWidth="1.5" />
          <text x="60" y="34" textAnchor="middle" fill="#e50914" fontFamily="Space Grotesk, sans-serif" fontWeight="800" fontSize="19" letterSpacing="1.6">
            NETFLIX
          </text>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 56" className="ceo-logo-svg" aria-hidden="true">
          <rect x="4" y="8" width="112" height="40" rx="10" fill="#131921" stroke="#fbbf24" strokeWidth="1.5" />
          <text x="60" y="30" textAnchor="middle" fill="#ffffff" fontFamily="Space Grotesk, sans-serif" fontWeight="700" fontSize="17">
            amazon
          </text>
          <path d="M34 36C48 43 72 43 86 35" stroke="#ff9900" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M81 33L87 35L84 40" stroke="#ff9900" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
      );
  }
}

function shuffleDeck(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function CeoLogoMemoryGame({ isSolved = false, submitting = false, onComplete }) {
  const reducedMotion = usePrefersReducedMotion();
  const timerRefs = useRef([]);
  const gridRef = useRef(null);

  const deck = useMemo(() => {
    const cards = [];
    for (const pair of CEO_PAIRS) {
      cards.push({
        id: `${pair.pairId}-logo`,
        pairId: pair.pairId,
        kind: "logo",
        company: pair.company,
        brandBg: pair.brandBg
      });
      cards.push({
        id: `${pair.pairId}-ceo`,
        pairId: pair.pairId,
        kind: "ceo",
        company: pair.company,
        ceoName: pair.ceoName,
        ceoRole: pair.ceoRole,
        photoUrl: pair.photoUrl,
        brandBg: pair.brandBg
      });
    }
    return shuffleDeck(cards);
  }, []);

  const [flippedIds, setFlippedIds] = useState([]);
  const [matchedPairIds, setMatchedPairIds] = useState(() =>
    isSolved ? CEO_PAIRS.map((p) => p.pairId) : []
  );
  const [mismatchIds, setMismatchIds] = useState([]);
  const [justMatchedIds, setJustMatchedIds] = useState([]);
  const [moves, setMoves] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isSolved) {
      setMatchedPairIds(CEO_PAIRS.map((p) => p.pairId));
    }
  }, [isSolved]);

  useEffect(() => {
    return () => {
      timerRefs.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  const schedule = (fn, delay) => {
    const id = setTimeout(fn, delay);
    timerRefs.current.push(id);
    return id;
  };

  const handleFlipCard = (card) => {
    if (isSolved || submitting || busy) return;
    if (matchedPairIds.includes(card.pairId)) return;
    if (flippedIds.includes(card.id)) return;

    const nextFlipped = [...flippedIds, card.id];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length < 2) return;

    const nextMoves = moves + 1;
    setMoves(nextMoves);
    setBusy(true);

    const firstCard = deck.find((c) => c.id === nextFlipped[0]);
    const secondCard = card;

    if (
      firstCard &&
      firstCard.pairId === secondCard.pairId &&
      firstCard.kind !== secondCard.kind
    ) {
      // Matched Logo + CEO pair!
      setJustMatchedIds([firstCard.id, secondCard.id]);
      schedule(() => {
        const updatedMatched = [...matchedPairIds, secondCard.pairId];
        setMatchedPairIds(updatedMatched);
        setJustMatchedIds([]);
        setFlippedIds([]);
        setBusy(false);

        if (updatedMatched.length === CEO_PAIRS.length) {
          schedule(() => {
            onComplete?.({
              completed: true,
              score: CEO_PAIRS.length,
              moves: nextMoves
            });
          }, 360);
        }
      }, 480);
    } else {
      // Mismatch — shake and flip both back to initial face-down state
      setMismatchIds([firstCard.id, secondCard.id]);
      if (!reducedMotion && gridRef.current) {
        const els = nextFlipped
          .map((id) => gridRef.current.querySelector(`[data-card-id="${id}"]`))
          .filter(Boolean);
        if (els.length) {
          gsap.fromTo(els, { x: -6 }, { x: 0, duration: 0.36, ease: "elastic.out(1.2, 0.3)" });
        }
      }

      schedule(() => {
        setMismatchIds([]);
        setFlippedIds([]);
        setBusy(false);
      }, 820);
    }
  };

  return (
    <div className="ceo-match-wrap">
      <div className="ceo-match-hud">
        <span className="badge badge--available mono">
          Pairs Matched: {matchedPairIds.length} / {CEO_PAIRS.length}
        </span>
        <span className="badge mono">Flips: {moves}</span>
        <span className="badge badge--completed mono">Reward: 10,000 Coins · No Penalty</span>
      </div>

      <div ref={gridRef} className="ceo-match-grid" role="grid" aria-label="12-Card Company Logo and CEO Matching Game">
        {deck.map((card, index) => {
          const isMatched = matchedPairIds.includes(card.pairId);
          const isFlipped = isMatched || flippedIds.includes(card.id);
          const isMismatch = mismatchIds.includes(card.id);
          const isJustMatched = justMatchedIds.includes(card.id);

          return (
            <button
              key={card.id}
              type="button"
              data-card-id={card.id}
              disabled={isMatched || submitting || (busy && !isFlipped)}
              onClick={() => handleFlipCard(card)}
              className={`ceo-card ${isFlipped ? "ceo-card--flipped" : ""} ${
                isMatched ? "ceo-card--matched" : ""
              } ${isJustMatched ? "ceo-card--just-matched" : ""} ${
                isMismatch ? "ceo-card--mismatch" : ""
              }`}
              aria-label={
                isMatched
                  ? `${card.company} matched`
                  : isFlipped
                    ? card.kind === "logo"
                      ? `${card.company} logo`
                      : `${card.ceoName}`
                    : `Hidden card ${index + 1}`
              }
            >
              <div className="ceo-card__inner">
                {/* Face-down golden mystery back */}
                <div className="ceo-card__face ceo-card__face--back">
                  <span className="ceo-card__back-num mono">?</span>
                  <span className="ceo-card__back-tag mono">B2B</span>
                </div>

                {/* Face-up front: Logo OR CEO Photo + Name */}
                <div className="ceo-card__face ceo-card__face--front">
                  {card.kind === "logo" ? (
                    <div className="ceo-card__logo-content">
                      <CompanyLogoEmblem pairId={card.pairId} />
                      <span className="ceo-card__label">{card.company}</span>
                    </div>
                  ) : (
                    <div className="ceo-card__ceo-content">
                      <div className="ceo-card__photo-frame" style={{ background: card.brandBg }}>
                        <SafeImage
                          src={card.photoUrl}
                          alt={card.ceoName}
                          fallbackText={card.ceoName
                            .split(" ")
                            .map((w) => w[0])
                            .join("")
                            .slice(0, 2)}
                          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }}
                        />
                      </div>
                      <div className="ceo-card__ceo-meta">
                        <span className="ceo-card__label">{card.ceoName}</span>
                        <span className="ceo-card__role mono">{card.ceoRole}</span>
                      </div>
                    </div>
                  )}

                  {isMatched && <span className="ceo-card__check mono">✓</span>}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
