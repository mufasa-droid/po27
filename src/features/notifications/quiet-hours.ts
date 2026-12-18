import { formatTimeInTimezone } from "@/lib/time/timezone";

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/**
 * Checks whether a UTC instant falls inside quiet hours in the user's IANA timezone.
 * Handles overnight spans (e.g. 22:00 -> 06:00) and same-day spans (e.g. 13:00 -> 14:00).
 */
export function isWithinQuietHours(
  utcInstant: Date,
  quietStartHHMM: string,
  quietEndHHMM: string,
  timeZone: string,
): boolean {
  const startMins = toMinutes(quietStartHHMM);
  const endMins = toMinutes(quietEndHHMM);
  if (startMins === endMins) return false;

  const localHHMM = formatTimeInTimezone(utcInstant.toISOString(), timeZone);
  const currentMins = toMinutes(localHHMM);

  if (startMins < endMins) {
    return currentMins >= startMins && currentMins < endMins;
  }

  // Overnight wrap (e.g. 22:00 -> 06:00)
  return currentMins >= startMins || currentMins < endMins;
}
