/**
 * Custom symbolic B2B SVG Logo ("Brain to Business")
 * Features connected neural nodes bridging B -> 2 -> B (idea to execution),
 * available in full wordmark and compact icon-only variants.
 */
export function B2BLogo({ variant = "full", size = "md", className = "" }) {
  const sizes = {
    sm: { icon: 32, text: "1.05rem" },
    md: { icon: 42, text: "1.35rem" },
    lg: { icon: 58, text: "1.85rem" }
  };
  const dim = sizes[size] || sizes.md;

  return (
    <div className={`b2b-logo b2b-logo--${variant} ${className}`} aria-label="Brain to Business (B2B)">
      <svg
        width={dim.icon}
        height={dim.icon}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="b2b-logo__mark"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="b2b-emblem-grad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="52%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="15"
          fill="#0b1120"
          stroke="url(#b2b-emblem-grad)"
          strokeWidth="2.4"
        />
        {/* Neural / idea-to-execution bridge */}
        <path
          d="M15 19 L32 13 L49 19"
          stroke="url(#b2b-emblem-grad)"
          strokeWidth="1.75"
          strokeLinecap="round"
          opacity="0.8"
        />
        <circle className="b2b-node" cx="15" cy="19" r="2.5" fill="#22d3ee" />
        <circle className="b2b-node" cx="32" cy="13" r="2.8" fill="#818cf8" />
        <circle className="b2b-node" cx="49" cy="19" r="2.5" fill="#f59e0b" />
        <text
          x="32"
          y="41.5"
          textAnchor="middle"
          fontFamily="Space Grotesk, Inter, system-ui, sans-serif"
          fontWeight="800"
          fontSize="20"
          letterSpacing="0.5"
          fill="#f8fafc"
        >
          B<tspan fill="#22d3ee">2</tspan>B
        </text>
        <path
          d="M17 48.5 H47"
          stroke="url(#b2b-emblem-grad)"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.85"
        />
      </svg>

      {variant === "full" && (
        <div className="b2b-logo__text">
          <span className="b2b-logo__title" style={{ fontSize: dim.text }}>
            Brain <span className="b2b-logo__accent">to</span> Business
          </span>
          <span className="b2b-logo__sub">PUZZLE ARENA</span>
        </div>
      )}
    </div>
  );
}
