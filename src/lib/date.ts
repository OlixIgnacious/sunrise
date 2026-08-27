/** Local-calendar-day key, e.g. "2026-08-27". Uses the device's local timezone. */
export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Format a time as e.g. "6:42 AM" in the device's locale/timezone. */
export function formatTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

/**
 * Format a time in a specific IANA timezone (e.g. "America/New_York"), so the
 * sunrise reads as the wall-clock time at the location. Falls back to the
 * device's timezone when `timezone` is null (SunCalc offline fallback).
 */
export function formatTimeInZone(d: Date, timezone: string | null): string {
  if (!timezone) return formatTime(d);
  try {
    return d.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: timezone,
    });
  } catch {
    return formatTime(d);
  }
}

/** Human relative label from now, e.g. "in 8h 15m" / "in 12m" / "now". */
export function relativeFromNow(target: Date): string {
  const diffMs = target.getTime() - Date.now();
  if (diffMs <= 0) return 'now';
  const totalMin = Math.round(diffMs / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h <= 0) return `in ${m}m`;
  return `in ${h}h ${m}m`;
}
