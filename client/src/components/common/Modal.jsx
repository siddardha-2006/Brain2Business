import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion.js";
import { Button } from "./Button.jsx";

export function Modal({ open, closing = false, title, maxWidth, onClose, children }) {
  const backdropRef = useRef(null);
  const cardRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (!open || closing) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, closing, onClose]);

  useGSAP(
    () => {
      if (!open || reducedMotion || !cardRef.current || closing) return;
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 18, scale: 0.9, rotation: 0 },
        { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.28, ease: "power2.out" }
      );
      if (backdropRef.current) {
        gsap.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: 0.22 });
      }
    },
    { dependencies: [open, reducedMotion] }
  );

  // Morph / collapse question board into center when transforming back into puzzle pieces
  useEffect(() => {
    if (!open || !closing || reducedMotion) return;
    if (cardRef.current) {
      gsap.to(cardRef.current, {
        scale: 0.45,
        rotation: 180,
        opacity: 0,
        borderRadius: "42px",
        duration: 0.34,
        ease: "power2.in"
      });
    }
    if (backdropRef.current) {
      gsap.to(backdropRef.current, {
        opacity: 0,
        duration: 0.36,
        ease: "power2.in"
      });
    }
  }, [open, closing, reducedMotion]);

  if (!open) return null;

  return (
    <div
      ref={backdropRef}
      className="modal-backdrop"
      style={closing ? { pointerEvents: "none" } : undefined}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (!closing && e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="modal-card" ref={cardRef} style={maxWidth ? { maxWidth } : undefined}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "1rem",
            gap: "1rem"
          }}
        >
          <h3 style={{ fontSize: "1.15rem" }}>{title}</h3>
          <Button variant="secondary" size="sm" onClick={onClose} disabled={closing} aria-label="Close modal">
            Close
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
