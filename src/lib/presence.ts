/** Canlı varlık (presence) sabitleri ve yardımcılar. */

export const PRESENCE_ONLINE_MS = 90_000; // 90 sn içinde heartbeat → çevrim içi
export const PRESENCE_HEARTBEAT_MS = 30_000; // istemci gönderim aralığı
export const PRESENCE_THROTTLE_MS = 20_000; // kullanıcı başına DB yazım sınırı
export const PRESENCE_POLL_MS = 20_000; // yönetim sayfası yenileme

export function isOnline(lastSeenAt: Date | string | null | undefined, now = Date.now()): boolean {
  if (!lastSeenAt) return false;
  const t = typeof lastSeenAt === "string" ? new Date(lastSeenAt).getTime() : lastSeenAt.getTime();
  if (!Number.isFinite(t)) return false;
  return now - t < PRESENCE_ONLINE_MS;
}

/** Avrupa/İstanbul duyarlı göreli süre (tr). */
export function fmtRelativeTr(d: Date | string | null | undefined, now = Date.now()): string {
  if (!d) return "hiç görülmedi";
  const t = typeof d === "string" ? new Date(d).getTime() : d.getTime();
  if (!Number.isFinite(t)) return "hiç görülmedi";
  const sec = Math.max(0, Math.round((now - t) / 1000));
  if (sec < 45) return "az önce";
  if (sec < 3600) return `${Math.round(sec / 60)} dk önce`;
  if (sec < 86400) return `${Math.round(sec / 3600)} sa önce`;
  const day = Math.round(sec / 86400);
  if (day === 1) return "dün";
  if (day < 30) return `${day} gün önce`;
  const mon = Math.round(day / 30);
  if (mon < 12) return `${mon} ay önce`;
  return `${Math.round(mon / 12)} yıl önce`;
}
