/** Local-calendar-day key, e.g. "2026-08-27". Uses the device's local timezone. */
export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Calendar-day key for an instant *at a location*, e.g. "2026-08-27".
 *
 * The device's calendar day is the wrong question to ask of location data: a
 * user in IST at 02:00 on the 28th is looking at a Los Angeles location that is
 * still on the 27th, so keying the sunrise cache by device day silently reads
 * the wrong day's entry. Falls back to the device day when the zone is unknown
 * (the SunCalc path), which is correct when the user is at their own location.
 */
export function dateKeyInZone(d: Date, timezone: string | null): string {
  if (!timezone) return dateKey(d);
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(d);

    const part = (type: string) => parts.find((p) => p.type === type)?.value;
    const y = part('year');
    const m = part('month');
    const day = part('day');

    return y && m && day ? `${y}-${m}-${day}` : dateKey(d);
  } catch {
    return dateKey(d);
  }
}

/** Same clock time, `days` calendar days later. Rolls over months and DST correctly. */
export function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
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

/** Weekday name at the location, e.g. "Thursday". */
export function weekdayInZone(d: Date, timezone: string | null): string {
  try {
    return d.toLocaleDateString([], {
      weekday: 'long',
      ...(timezone ? { timeZone: timezone } : {}),
    });
  } catch {
    return d.toLocaleDateString([], { weekday: 'long' });
  }
}

/** Short date at the location, e.g. "Aug 29". */
export function formatDayMonthInZone(d: Date, timezone: string | null): string {
  try {
    return d.toLocaleDateString([], {
      month: 'short',
      day: 'numeric',
      ...(timezone ? { timeZone: timezone } : {}),
    });
  } catch {
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  }
}

/** "Today" / "Tomorrow" for the near days, the weekday name beyond that. */
export function relativeDayLabel(d: Date, timezone: string | null, daysAhead: number): string {
  if (daysAhead === 0) return 'Today';
  if (daysAhead === 1) return 'Tomorrow';
  return weekdayInZone(d, timezone);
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
