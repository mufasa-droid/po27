/**
 * Pure IANA timezone and calendar-date helpers for scheduling and recurrence.
 * All persisted instants remain UTC; local wall-clock conversions respect DST.
 */

export type WeekStartsOn = "monday" | "sunday" | "saturday";

/**
 * Formats a UTC Date into a YYYY-MM-DD calendar key in the given IANA timezone.
 */
export function getLocalDateKey(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/**
 * Parses a YYYY-MM-DD date key into numeric components.
 */
export function parseDateKey(dateKey: string): {
  year: number;
  month: number;
  day: number;
} {
  const [y, m, d] = dateKey.split("-").map(Number);
  return {
    year: y ?? 1970,
    month: m ?? 1,
    day: d ?? 1,
  };
}

/**
 * Returns day of week (0 = Sunday .. 6 = Saturday) for a YYYY-MM-DD calendar date.
 */
export function getWeekdayNumber(dateKey: string): number {
  const { year, month, day } = parseDateKey(dateKey);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/**
 * Adds a signed number of calendar days to a YYYY-MM-DD date key.
 */
export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const { year, month, day } = parseDateKey(dateKey);
  const dt = new Date(Date.UTC(year, month - 1, day + deltaDays));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Returns the 7 YYYY-MM-DD date keys for the week containing anchorDateKey.
 */
export function getWeekDateKeys(
  anchorDateKey: string,
  weekStartsOn: WeekStartsOn = "monday",
): string[] {
  const weekday = getWeekdayNumber(anchorDateKey);
  const startDay =
    weekStartsOn === "sunday" ? 0 : weekStartsOn === "saturday" ? 6 : 1;
  const diff = (weekday - startDay + 7) % 7;
  const weekStart = addDaysToDateKey(anchorDateKey, -diff);
  return Array.from({ length: 7 }, (_, i) => addDaysToDateKey(weekStart, i));
}

/**
 * Computes the timezone offset in minutes (local - UTC) for a given UTC instant.
 */
function getTimezoneOffsetMinutes(utcInstant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(utcInstant);

  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  const hour = get("hour") === 24 ? 0 : get("hour");
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    hour,
    get("minute"),
    get("second"),
  );
  return Math.round((asUtc - utcInstant.getTime()) / 60_000);
}

/**
 * Converts a local wall-clock date (YYYY-MM-DD) and time (HH:MM) in an IANA timezone
 * into a UTC ISO-8601 timestamp, adjusting accurately for DST offsets.
 */
export function localDateTimeToUtcIso(
  dateKey: string,
  timeHHMM: string,
  timeZone: string,
): string {
  const { year, month, day } = parseDateKey(dateKey);
  const [hourStr, minuteStr] = timeHHMM.split(":");
  const hour = Number(hourStr ?? 0);
  const minute = Number(minuteStr ?? 0);

  const naiveUtcMs = Date.UTC(year, month - 1, day, hour, minute, 0);
  const firstOffset = getTimezoneOffsetMinutes(new Date(naiveUtcMs), timeZone);
  const candidateMs = naiveUtcMs - firstOffset * 60_000;
  const refinedOffset = getTimezoneOffsetMinutes(
    new Date(candidateMs),
    timeZone,
  );
  const finalMs = naiveUtcMs - refinedOffset * 60_000;

  return new Date(finalMs).toISOString();
}

/**
 * Formats a UTC ISO timestamp as HH:MM in the user's IANA timezone.
 */
export function formatTimeInTimezone(
  isoTimestamp: string,
  timeZone: string,
): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(isoTimestamp));
}

/**
 * Computes a stable ISO week identifier (e.g. "2026-W51") from a YYYY-MM-DD date key.
 */
export function getIsoWeekKey(dateKey: string): string {
  const { year, month, day } = parseDateKey(dateKey);
  const date = new Date(Date.UTC(year, month - 1, day));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((date.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}
