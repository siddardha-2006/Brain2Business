import { useEffect, useMemo, useRef, useState } from "react";

export function formatCountdownHms(ms) {
  if (ms === null || ms === undefined || Number.isNaN(Number(ms))) {
    return "00:00:00";
  }
  const totalSeconds = Math.max(0, Math.floor(Number(ms) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((v) => String(v).padStart(2, "0")).join(":");
}

/**
 * Tracks a live server-synchronized countdown from event.endsAt / event.serverNow.
 * Calls onExpire once when remaining time reaches 0.
 */
export function useEventCountdown(event, onExpire) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const expiredNotifiedRef = useRef(false);

  const skewMs = useMemo(() => {
    if (!event?.serverNow) return 0;
    const serverMs = new Date(event.serverNow).getTime();
    return Number.isNaN(serverMs) ? 0 : serverMs - Date.now();
  }, [event?.serverNow]);

  useEffect(() => {
    expiredNotifiedRef.current = false;
  }, [event?.endsAt, event?.hasStarted, event?.isCompleted]);

  useEffect(() => {
    if (!event?.hasStarted || event?.isCompleted || !event?.endsAt) {
      return undefined;
    }

    setNowMs(Date.now());
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, [event?.hasStarted, event?.isCompleted, event?.endsAt]);

  const remainingMs = useMemo(() => {
    if (!event?.hasStarted || !event?.endsAt) return null;
    if (event?.isCompleted) return 0;
    const endsMs = new Date(event.endsAt).getTime();
    if (Number.isNaN(endsMs)) return null;
    return Math.max(0, endsMs - (nowMs + skewMs));
  }, [event?.hasStarted, event?.isCompleted, event?.endsAt, nowMs, skewMs]);

  useEffect(() => {
    if (
      event?.hasStarted &&
      !event?.isCompleted &&
      remainingMs === 0 &&
      !expiredNotifiedRef.current
    ) {
      expiredNotifiedRef.current = true;
      onExpire?.();
    }
  }, [event?.hasStarted, event?.isCompleted, remainingMs, onExpire]);

  return {
    remainingMs,
    formatted: formatCountdownHms(remainingMs),
    isUrgent: remainingMs !== null && remainingMs > 0 && remainingMs <= 10 * 60 * 1000,
    isExpired: Boolean(event?.isCompleted) || remainingMs === 0
  };
}
