import { EventSettings } from "../models/EventSettings.js";
import { logEvent } from "./logger.js";

/**
 * Pure helper to calculate remaining ms for a started, uncompleted event.
 */
export function computeEventRemainingMs(settings, nowMs = Date.now()) {
  if (!settings?.hasStarted || settings?.isCompleted || !settings?.endsAt) {
    return null;
  }
  const endMs = new Date(settings.endsAt).getTime();
  if (Number.isNaN(endMs)) return null;
  return Math.max(0, endMs - nowMs);
}

/**
 * Loads EventSettings and automatically marks isCompleted = true once endsAt passes.
 */
export async function getSyncedEventSettings() {
  let settings = await EventSettings.findOne();
  if (!settings) {
    settings = await EventSettings.create({
      eventName: "Brain to Business",
      isActive: true,
      hasStarted: false,
      isCompleted: false,
      durationMinutes: 150,
      startedAt: null,
      endsAt: null
    });
  }

  if (settings.hasStarted && !settings.isCompleted && settings.endsAt) {
    const remaining = computeEventRemainingMs(settings);
    if (remaining !== null && remaining <= 0) {
      settings.isCompleted = true;
      await settings.save();
      logEvent("event_auto_completed", {
        eventName: settings.eventName,
        endsAt: settings.endsAt
      });
    }
  }

  return settings;
}

export function serializeEventStatus(settings) {
  const nowMs = Date.now();
  return {
    eventName: settings?.eventName || "Brain to Business",
    isActive: settings?.isActive ?? true,
    hasStarted: Boolean(settings?.hasStarted),
    isCompleted: Boolean(settings?.isCompleted),
    durationMinutes: settings?.durationMinutes || 150,
    startedAt: settings?.startedAt || null,
    endsAt: settings?.endsAt || null,
    remainingMs: computeEventRemainingMs(settings, nowMs),
    serverNow: new Date(nowMs).toISOString(),
    scoringStatus: settings?.scoringStatus || "pending_event_rules"
  };
}
