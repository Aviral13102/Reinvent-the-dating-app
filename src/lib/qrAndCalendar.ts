/**
 * Generates a crisp, deterministic scannable-style QR matrix SVG data URL
 * for Partner Café Date Pass vouchers, 3+3 Group Table check-ins, and UPI sheets.
 */
export function generateQrSvgDataUrl(payload: string, darkColor = "#1F1B18"): string {
  const size = 21;
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  const finderCell = (lr: number, lc: number) => {
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
  };

  const rects: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      let filled = false;
      if (r < 7 && c < 7) filled = finderCell(r, c);
      else if (r < 7 && c >= size - 7) filled = finderCell(r, c - (size - 7));
      else if (r >= size - 7 && c < 7) filled = finderCell(r - (size - 7), c);
      else if (r === 7 || c === 7) filled = false;
      else {
        hash ^= (r * 37 + c * 101 + payload.charCodeAt((r + c) % payload.length)) & 0xff;
        hash = Math.imul(hash, 16777619);
        filled = ((hash >>> 3) & 1) === 1;
      }

      if (filled) {
        rects.push(`<rect x="${c + 2}" y="${r + 2}" width="1" height="1" rx="0.18"/>`);
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 25" width="200" height="200" shape-rendering="crispEdges"><rect width="25" height="25" rx="2" fill="#FFFFFF"/><g fill="${darkColor}">${rects.join("")}</g></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Generates an RFC 5545 .ics calendar invite for confirmed café dates and Group Tables.
 */
export function buildIcsInvite(input: {
  uid: string;
  title: string;
  description: string;
  location: string;
  startIso: string;
  durationMinutes?: number;
}): string {
  const start = new Date(input.startIso);
  const end = new Date(start.getTime() + (input.durationMinutes ?? 75) * 60 * 1000);
  const fmt = (d: Date) =>
    d
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");

  const clean = (s: string) => s.replace(/\r?\n/g, "\\n").replace(/[,;]/g, " ");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Common Table//Bengaluru Offline Dating//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${input.uid}@commontable.in`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${clean(input.title)}`,
    `DESCRIPTION:${clean(input.description)}`,
    `LOCATION:${clean(input.location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
