// Scheduling is done in Paris time, whatever the server timezone (UTC on Vercel).
const TZ = "Europe/Paris";

function parisParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(date);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return { y: get("year"), m: get("month"), d: get("day"), h: get("hour"), min: get("minute"), s: get("second") };
}

// Paris offset from UTC (in ms) at a given instant.
function parisOffset(date: Date) {
  const p = parisParts(date);
  return Date.UTC(+p.y, +p.m - 1, +p.d, +p.h, +p.min, +p.s) - Math.floor(date.getTime() / 1000) * 1000;
}

// "2026-12-24T18:00" (Paris) -> ISO UTC string. Returns null if invalid.
export function parisLocalToIso(local: string): string | null {
  const asUtc = Date.parse(`${local}:00Z`);
  if (Number.isNaN(asUtc)) return null;
  let ts = asUtc - parisOffset(new Date(asUtc));
  ts = asUtc - parisOffset(new Date(ts)); // second pass for DST changes
  return new Date(ts).toISOString();
}

// ISO UTC string -> "2026-12-24T18:00" (Paris), for <input type="datetime-local">.
export function isoToParisLocal(iso: string | null): string {
  if (!iso) return "";
  const p = parisParts(new Date(iso));
  return `${p.y}-${p.m}-${p.d}T${p.h}:${p.min}`;
}

// ISO UTC string -> "December 24, 2026 at 6:00 PM" (Paris).
export function formatParis(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-US", {
    timeZone: TZ, day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit",
  }) + " (Paris)";
}
