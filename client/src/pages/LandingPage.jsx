import { useRef } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { B2BLogo } from "../components/branding/B2BLogo.jsx";
import { SimpleAmbientBackdrop } from "../components/common/SimpleAmbientBackdrop.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";

export function LandingPage() {
  const containerRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion) return;
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.from(".hero-logo", { opacity: 0, y: -16, scale: 0.94, duration: 0.5 })
        .from(".hero-title", { opacity: 0, y: 20, duration: 0.45 }, "-=0.25")
        .from(".hero-sub", { opacity: 0, y: 14, duration: 0.4 }, "-=0.25")
        .from(".entry-card", { opacity: 0, y: 22, stagger: 0.12, duration: 0.45 }, "-=0.2")
        .from(".stage-chip", { opacity: 0, y: 10, stagger: 0.07, duration: 0.3 }, "-=0.2");
    },
    { scope: containerRef, dependencies: [reducedMotion] }
  );

  return (
    <div className="arena-shell" ref={containerRef}>
      <SimpleAmbientBackdrop variant="hero" />
      <header className="topbar">
        <div className="container topbar__inner">
          <B2BLogo variant="full" size="sm" />
          <div style={{ display: "flex", gap: "0.65rem" }}>
            <Link to="/team/login" className="btn btn--primary btn--sm">
              Team Login
            </Link>
          </div>
        </div>
      </header>

      <main className="container" style={{ paddingTop: "3.75rem", paddingBottom: "4.5rem" }}>
        <section style={{ maxWidth: 820, margin: "0 auto", textAlign: "center" }}>
          <div className="hero-logo" style={{ display: "inline-block", marginBottom: "1.5rem" }}>
            <B2BLogo variant="full" size="lg" />
          </div>

          <h1
            className="hero-title"
            style={{
              fontSize: "clamp(2.1rem, 4.6vw, 3.35rem)",
              letterSpacing: "-0.03em",
              marginBottom: "1rem"
            }}
          >
            From Sharp Ideas to Strategic Execution
          </h1>

          <p
            className="hero-sub"
            style={{
              fontSize: "1.08rem",
              color: "var(--text-secondary)",
              maxWidth: 640,
              margin: "0 auto 2.2rem"
            }}
          >
            Welcome to the <strong>Brain to Business (B2B)</strong> multi-stage puzzle arena.
            Compete with your team across escalating difficulty tiers—unlocking Medium, Hard, and
            the Bonus Stage through server-verified progression.
          </p>

          <div
            style={{
              display: "flex",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: "0.65rem",
              marginBottom: "2.8rem"
            }}
          >
            {[
              { label: "Stage 1 · Easy", theme: "easy" },
              { label: "Stage 2 · Medium", theme: "medium" },
              { label: "Stage 3 · Hard", theme: "hard" },
              { label: "Bonus Stage", theme: "bonus" }
            ].map((item) => (
              <span
                key={item.theme}
                className="badge badge--available stage-chip"
                data-stage-theme={item.theme}
              >
                {item.label}
              </span>
            ))}
          </div>
        </section>

        <section style={{ maxWidth: 460, margin: "0 auto" }}>
          <div className="card card--stage entry-card" data-stage-theme="easy" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "1.25rem" }}>
            <div>
              <span className="badge badge--available" style={{ marginBottom: "0.75rem" }}>
                Competitor Portal
              </span>
              <h2 style={{ fontSize: "1.45rem", marginBottom: "0.5rem" }}>Team Arena</h2>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.94rem" }}>
                Sign in with your team credentials to enter your active puzzle stage and track your
                progression.
              </p>
            </div>
            <Link to="/team/login" className="btn btn--primary" style={{ width: "100%" }}>
              Enter Team Login
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
