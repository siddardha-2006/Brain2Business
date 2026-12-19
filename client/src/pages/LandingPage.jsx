import { useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { B2BLogo } from "../components/branding/B2BLogo.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";

export function LandingPage() {
  const containerRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) return;
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".landing-hero__logo", { opacity: 0, y: 14, duration: 0.55 })
        .from(".landing-hero__title", { opacity: 0, y: 16, duration: 0.5 }, "-=0.28")
        .from(".landing-hero__cta", { opacity: 0, y: 12, duration: 0.45 }, "-=0.25");
    },
    { scope: containerRef, dependencies: [reducedMotion] }
  );

  return (
    <div className="landing-fullscreen" ref={containerRef}>
      <video
        className="landing-bg-video"
        src="/assets/b2b-evolution.mp4"
        autoPlay={!reducedMotion}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
      />
      <div className="landing-bg-overlay" aria-hidden="true" />

      <header className="topbar landing-topbar">
        <div className="container topbar__inner">
          <B2BLogo variant="full" size="sm" />
          <div style={{ display: "flex", gap: "0.65rem" }}>
            <Link to="/team/login" className="btn btn--primary btn--sm">
              Team Login
            </Link>
          </div>
        </div>
      </header>

      <main className="container landing-hero">
        <div className="landing-hero__logo">
          <B2BLogo variant="icon" size="lg" />
        </div>
        <h1 className="landing-hero__title">Brain to Business · Mind Maze</h1>
        <div className="landing-hero__cta">
          <Link to="/team/login" className="btn btn--primary">
            Enter Team Login
          </Link>
        </div>
      </main>
    </div>
  );
}
