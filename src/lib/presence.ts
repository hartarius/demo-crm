/** Live presence constants and helpers. */

export const PRESENCE_ONLINE_MS = 90_000; // heartbeat within 90 s → online
export const PRESENCE_HEARTBEAT_MS = 30_000; // client send interval
export const PRESENCE_THROTTLE_MS = 20_000; // per-user DB write throttle
export const PRESENCE_POLL_MS = 20_000; // admin page refresh

export function isOnline(lastSeenAt: Date | string | null | undefined, now = Date.now()): boolean {
  if (!lastSeenAt) return false;
  const t = typeof lastSeenAt === "string" ? new Date(lastSeenAt).getTime() : lastSeenAt.getTime();
  if (!Number.isFinite(t)) return false;
  return now - t < PRESENCE_ONLINE_MS;
}

/** Relative time (Europe/Istanbul aware) in English. */
export function fmtRelativeTr(d: Date | string | null | undefined, now = Date.now()): string {
  if (!d) return "never seen";
  const t = typeof d === "string" ? new Date(d).getTime() : d.getTime();
  if (!Number.isFinite(t)) return "never seen";
  const sec = Math.max(0, Math.round((now - t) / 1000));
  if (sec < 45) return "just now";
  if (sec < 3600) return `${Math.round(sec / 60)} min ago`;
  if (sec < 86400) return `${Math.round(sec / 3600)} h ago`;
  const day = Math.round(sec / 86400);
  if (day === 1) return "yesterday";
  if (day < 30) return `${day} days ago`;
  const mon = Math.round(day / 30);
  if (mon < 12) return `${mon} ${mon === 1 ? "month" : "months"} ago`;
  const yr = Math.round(mon / 12);
  return `${yr} ${yr === 1 ? "year" : "years"} ago`;
}
