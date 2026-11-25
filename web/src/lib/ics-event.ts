/** Builds a downloadable .ics file for one live class so a student
 *  gets a real device/calendar reminder instead of relying on opening
 *  the app again before it starts. No library needed - a single VEVENT
 *  is a handful of plain text lines. */
export function buildIcsDataUrl(input: {
  title: string;
  description?: string;
  startsAt: string;
  durationMinutes: number;
  url?: string | null;
}) {
  const start = new Date(input.startsAt);
  const end = new Date(start.getTime() + input.durationMinutes * 60000);
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const escapeText = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Loksewa Plus//Live Classes//EN",
    "BEGIN:VEVENT",
    `UID:${crypto.randomUUID()}@loksewaplus.com`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escapeText(input.title)}`,
    input.description ? `DESCRIPTION:${escapeText(input.description)}` : null,
    input.url ? `URL:${input.url}` : null,
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);

  // A data: URI, not a blob: URL - this app's CSP only allows blob:
  // for a couple of specific directives, and data: avoids that
  // entirely for what's only ever a small handful of text lines.
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}
