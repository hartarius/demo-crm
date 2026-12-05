import type { JobStatus } from "@prisma/client";

export const JOB_STATUSES: { value: JobStatus; label: string; className: string; dot: string }[] = [
  { value: "TEKLIF", label: "Quote", className: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300", dot: "bg-amber-500" },
  { value: "SIPARIS", label: "Order", className: "bg-blue-100 text-blue-800 dark:bg-blue-500/15 dark:text-blue-300", dot: "bg-blue-500" },
  { value: "URETIMDE", label: "In production", className: "bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300", dot: "bg-violet-500" },
  { value: "TESLIM_EDILDI", label: "Delivered", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300", dot: "bg-emerald-500" },
  { value: "IPTAL", label: "Cancelled", className: "bg-zinc-200 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-300", dot: "bg-zinc-400" },
];

export const OPEN_STATUSES: JobStatus[] = ["TEKLIF", "SIPARIS", "URETIMDE"];

export function statusMeta(s: JobStatus) {
  return JOB_STATUSES.find((x) => x.value === s) ?? JOB_STATUSES[0];
}

export const PRODUCT_SUGGESTIONS = [
  "Roof Rack System", "Bike Carrier", "Ski Carrier", "Kayak Carrier", "Cargo Box",
  "Platform", "Motorcycle Carrier", "Custom Build Carrier", "Hitch Accessory", "Lock Set",
  "Installation Service", "Shipping", "Repair & Maintenance", "Spare Part",
];
