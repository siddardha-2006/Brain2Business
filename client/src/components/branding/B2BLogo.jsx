import { useId } from "react";

/**
 * B2B ("Brain to Business") Minimalist Vector Logo
 * Restrained obsidian, platinum-white, and champagne-gold palette pairing
 * a monoline neural brain hemisphere with rising business growth pillars.
 */
export function B2BLogo({ variant = "full", size = "md", className = "" }) {
  const uid = useId().replace(/:/g, "");
  const sizes = {
    sm: { icon: 38, text: "1.08rem", sub: "0.62rem" },
    md: { icon: 48, text: "1.38rem", sub: "0.66rem" },
    lg: { icon: 74, text: "1.95rem", sub: "0.74rem" }
  };
  const dim = sizes[size] || sizes.md;

  const rimGradId = `${uid}-rim`;
  const bgGradId = `${uid}-bg`;
  const brainGradId = `${uid}-brain`;
  const goldGradId = `${uid}-gold`;

  return (
    <div className={`b2b-logo b2b-logo--${variant} ${className}`} aria-label="Brain to Business (B2B)">
      <svg
        width={dim.icon}
        height={dim.icon}
        viewBox="0 0 80 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="b2b-logo__mark"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={rimGradId} x1="8" y1="8" x2="72" y2="72" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#475569" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#facc15" stopOpacity="0.72" />
          </linearGradient>
          <linearGradient id={bgGradId} x1="12" y1="8" x2="68" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#131926" />
            <stop offset="100%" stopColor="#07090f" />
          </linearGradient>
          <linearGradient id={brainGradId} x1="16" y1="16" x2="38" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id={goldGradId} x1="42" y1="18" x2="64" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="55%" stopColor="#eab308" />
            <stop offset="100%" stopColor="#a16207" />
          </linearGradient>
        </defs>

        {/* Minimal Obsidian Frame */}
        <rect
          x="5"
          y="5"
          width="70"
          height="70"
          rx="21"
          fill={`url(#${bgGradId})`}
          stroke={`url(#${rimGradId})`}
          strokeWidth="1.6"
        />

        {/* LEFT: Minimal Monoline Brain Hemisphere (Platinum) */}
        <path
          d="M37.5 18C31.2 15.2 22.8 17.6 19.8 24.4C15.8 26 14.8 33 18.2 37.6C16.8 42.6 21.6 48.2 28.4 47.8C31.6 48.8 35.2 48 37.5 45.6V18Z"
          fill="#f8fafc"
          fillOpacity="0.05"
          stroke={`url(#${brainGradId})`}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M33.5 23.5C29 22.6 25.4 24.4 24.2 27.6"
          stroke="#e2e8f0"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M35.5 32.5H27L22.8 36"
          stroke="#e2e8f0"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="27.8" r="1.9" fill="#f8fafc" />
        <circle cx="22.6" cy="36.1" r="1.9" fill="#facc15" />

        {/* RIGHT: Clean Business Growth Pillars & Trajectory (Champagne Gold) */}
        <rect x="43" y="38" width="4.8" height="10" rx="1.4" fill={`url(#${goldGradId})`} fillOpacity="0.65" />
        <rect x="50.2" y="30.5" width="4.8" height="17.5" rx="1.4" fill={`url(#${goldGradId})`} fillOpacity="0.82" />
        <rect x="57.4" y="22.5" width="4.8" height="25.5" rx="1.4" fill={`url(#${goldGradId})`} />

        {/* Minimal Upward Growth Vector */}
        <path
          d="M42 38L50 30L54 32.6L63.5 17.5"
          stroke="#fef08a"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M58.4 17.6H63.8V23"
          stroke="#fef08a"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Minimal Unboxed B2B Wordmark */}
        <text
          x="40"
          y="65.5"
          textAnchor="middle"
          fontFamily="Space Grotesk, Inter, system-ui, sans-serif"
          fontWeight="700"
          fontSize="11.5"
          letterSpacing="2.4"
          fill="#f8fafc"
        >
          B<tspan fill="#facc15">2</tspan>B
        </text>
      </svg>

      {variant === "full" && (
        <div className="b2b-logo__text">
          <span className="b2b-logo__title" style={{ fontSize: dim.text }}>
            Brain <span className="b2b-logo__accent">to</span> Business
          </span>
          <span className="b2b-logo__sub" style={{ fontSize: dim.sub }}>
            MIND MAZE
          </span>
        </div>
      )}
    </div>
  );
}
