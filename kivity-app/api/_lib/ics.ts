/**
 * iCalendar (RFC 5545) feed builder for Kivity.
 *
 * Pure, dependency-free functions so they can be unit tested without a database
 * or network. The calendar feed endpoint maps Supabase Activity rows to IcsEvent
 * objects and calls buildICS(). Native calendar apps (Apple/Google/Android) handle
 * recurrence expansion and reminder delivery (VALARM) — no push infrastructure needed.
 *
 * Time model: events use FLOATING local time (no timezone, no Z suffix). "Emma's swim
 * at 16:00" shows at 16:00 wall-clock on every device regardless of the viewer's
 * timezone, which is the correct semantics for a local family activity and avoids
 * shipping a hand-rolled VTIMEZONE block.
 */

export interface IcsRecurrence {
  pattern: 'daily' | 'weekly' | 'monthly';
  days?: string[];     // weekly only, iCal weekday codes e.g. ['MO','WE','FR']
  interval?: number;   // every N days/weeks/months (default 1)
  endDate?: string;    // ISO date 'YYYY-MM-DD' (optional)
}

export interface IcsEvent {
  uid: string;                       // stable unique id, e.g. activityId
  title: string;
  dateISO: string;                   // 'YYYY-MM-DD' (event start date)
  startTime?: string | null;         // 'HH:MM' — omit for an all-day event
  endTime?: string | null;           // 'HH:MM'
  location?: string | null;
  description?: string | null;
  childName?: string | null;         // shown in summary + categories
  cancelled?: boolean;
  alarmMinutesBefore?: number | null; // VALARM trigger; null/undefined => no alarm
  recurrence?: IcsRecurrence | null;
  updatedAtISO?: string | null;       // drives DTSTAMP / LAST-MODIFIED
}

const VALID_WEEKDAYS = new Set(['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']);

/** Escape a value for an iCalendar TEXT field (RFC 5545 section 3.3.11). */
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\n|\r/g, '\\n');
}

/** Fold a content line to <=75 octets per RFC 5545 section 3.1 (CRLF + single space). */
export function foldLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  let remaining = line;
  parts.push(remaining.slice(0, 75));
  remaining = remaining.slice(75);
  while (remaining.length > 0) {
    parts.push(' ' + remaining.slice(0, 74));
    remaining = remaining.slice(74);
  }
  return parts.join('\r\n');
}

/** 'YYYY-MM-DD' -> 'YYYYMMDD' */
function compactDate(dateISO: string): string {
  return dateISO.slice(0, 10).replace(/-/g, '');
}

/** 'HH:MM' -> 'HHMMSS' (seconds zero-padded). */
function compactTime(time: string): string {
  const [h = '00', m = '00'] = time.split(':');
  return `${h.padStart(2, '0')}${m.padStart(2, '0')}00`;
}

/** Add one day to a 'YYYY-MM-DD' string (UTC-safe, no timezone drift). */
function nextDay(dateISO: string): string {
  const d = new Date(`${dateISO.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Add minutes to an 'HH:MM' time, clamping at 23:59 (no day rollover for MVP). */
function addMinutes(time: string, minutes: number): string {
  const [h, m] = time.split(':').map((n) => parseInt(n, 10));
  let total = h * 60 + m + minutes;
  if (total > 23 * 60 + 59) total = 23 * 60 + 59;
  if (total < 0) total = 0;
  const hh = Math.floor(total / 60).toString().padStart(2, '0');
  const mm = (total % 60).toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

/** Current UTC timestamp as 'YYYYMMDDTHHMMSSZ'. */
function utcStamp(iso?: string | null): string {
  const d = iso ? new Date(iso) : new Date();
  const safe = isNaN(d.getTime()) ? new Date() : d;
  return safe.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/**
 * Build an RRULE value (without the leading "RRULE:") from a Kivity recurrence object.
 * Returns null when the recurrence is absent or unrecognised.
 */
export function buildRRule(recurrence?: IcsRecurrence | null): string | null {
  if (!recurrence || !recurrence.pattern) return null;
  const interval = recurrence.interval && recurrence.interval > 1 ? recurrence.interval : null;
  const parts: string[] = [];

  switch (recurrence.pattern) {
    case 'daily':
      parts.push('FREQ=DAILY');
      break;
    case 'weekly': {
      parts.push('FREQ=WEEKLY');
      const days = (recurrence.days || [])
        .map((d) => d.toUpperCase())
        .filter((d) => VALID_WEEKDAYS.has(d));
      if (days.length > 0) parts.push(`BYDAY=${days.join(',')}`);
      break;
    }
    case 'monthly':
      parts.push('FREQ=MONTHLY');
      break;
    default:
      return null;
  }

  if (interval) parts.push(`INTERVAL=${interval}`);
  if (recurrence.endDate) parts.push(`UNTIL=${compactDate(recurrence.endDate)}T235959Z`);
  return parts.join(';');
}

/** Build the VEVENT lines for a single event (unfolded). */
function buildEventLines(event: IcsEvent): string[] {
  const lines: string[] = [];
  lines.push('BEGIN:VEVENT');
  lines.push(`UID:${event.uid}@kivity.app`);
  lines.push(`DTSTAMP:${utcStamp()}`);

  const dateCompact = compactDate(event.dateISO);

  if (event.startTime) {
    const endTime = event.endTime || addMinutes(event.startTime, 60);
    lines.push(`DTSTART:${dateCompact}T${compactTime(event.startTime)}`);
    lines.push(`DTEND:${dateCompact}T${compactTime(endTime)}`);
  } else {
    // All-day event: DTEND is exclusive (next day).
    lines.push(`DTSTART;VALUE=DATE:${dateCompact}`);
    lines.push(`DTEND;VALUE=DATE:${compactDate(nextDay(event.dateISO))}`);
  }

  const rrule = buildRRule(event.recurrence);
  if (rrule) lines.push(`RRULE:${rrule}`);

  const summary = event.childName ? `${event.title} · ${event.childName}` : event.title;
  lines.push(`SUMMARY:${escapeText(summary)}`);

  if (event.location) lines.push(`LOCATION:${escapeText(event.location)}`);

  const descParts: string[] = [];
  if (event.description) descParts.push(event.description);
  descParts.push('Synced from Kivity');
  lines.push(`DESCRIPTION:${escapeText(descParts.join('\n'))}`);

  if (event.childName) lines.push(`CATEGORIES:${escapeText(event.childName)}`);
  if (event.cancelled) lines.push('STATUS:CANCELLED');
  if (event.updatedAtISO) lines.push(`LAST-MODIFIED:${utcStamp(event.updatedAtISO)}`);

  if (
    !event.cancelled &&
    event.startTime &&
    typeof event.alarmMinutesBefore === 'number' &&
    event.alarmMinutesBefore > 0
  ) {
    lines.push('BEGIN:VALARM');
    lines.push('ACTION:DISPLAY');
    lines.push(`DESCRIPTION:${escapeText(summary)}`);
    lines.push(`TRIGGER:-PT${Math.round(event.alarmMinutesBefore)}M`);
    lines.push('END:VALARM');
  }

  lines.push('END:VEVENT');
  return lines;
}

export interface BuildICSOptions {
  calendarName?: string;
  /** Auto-refresh hint for subscribing clients, in minutes (default 60). */
  refreshMinutes?: number;
}

/** Build a complete, foldable VCALENDAR document from a list of events. */
export function buildICS(events: IcsEvent[], options: BuildICSOptions = {}): string {
  const calendarName = options.calendarName || 'Kivity Family Calendar';
  const refreshMinutes = options.refreshMinutes && options.refreshMinutes > 0 ? options.refreshMinutes : 60;

  const lines: string[] = [];
  lines.push('BEGIN:VCALENDAR');
  lines.push('VERSION:2.0');
  lines.push('PRODID:-//Kivity//Family Calendar Feed//EN');
  lines.push('CALSCALE:GREGORIAN');
  lines.push('METHOD:PUBLISH');
  lines.push(`X-WR-CALNAME:${escapeText(calendarName)}`);
  lines.push(`NAME:${escapeText(calendarName)}`);
  lines.push(`X-PUBLISHED-TTL:PT${refreshMinutes}M`);
  lines.push(`REFRESH-INTERVAL;VALUE=DURATION:PT${refreshMinutes}M`);

  for (const event of events) {
    for (const line of buildEventLines(event)) lines.push(line);
  }

  lines.push('END:VCALENDAR');

  return lines.map(foldLine).join('\r\n') + '\r\n';
}
