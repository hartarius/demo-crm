"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { geocodeAddress } from "@/lib/dealers";
import { GEO_ACCURACY } from "@/lib/dealer-meta";

export type DealerFormState = { error?: string; fieldErrors?: Record<string, string> };

const opt = (v: FormDataEntryValue | null, max = 500) => {
  const s = String(v ?? "").trim().slice(0, max);
  return s ? s : null;
};
const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").trim().replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};

export async function saveDealer(_prev: DealerFormState, form: FormData): Promise<DealerFormState> {
  await requireAdmin();
  const id = opt(form.get("id"));
  const name = String(form.get("name") ?? "").trim();
  const fieldErrors: Record<string, string> = {};
  if (!name) fieldErrors.name = "Dealer name is required.";
  if (name.length > 200) fieldErrors.name = "Dealer name is too long.";
  const lat = num(form.get("lat"));
  const lng = num(form.get("lng"));
  if ((lat === null) !== (lng === null) || Number.isNaN(lat) || Number.isNaN(lng) || (lat !== null && (lat < 34 || lat > 43 || lng! < 24 || lng! > 46))) {
    fieldErrors.lat = "Invalid location (latitude/longitude must be within Türkiye's bounds).";
  }
  const phone = opt(form.get("phone"), 60);
  if (phone && !/^[+0-9 ()\-./]{7,30}$/.test(phone)) fieldErrors.phone = "Invalid phone.";
  const mapsUrl = opt(form.get("mapsUrl"), 1000);
  if (mapsUrl && !/^https:\/\//.test(mapsUrl)) fieldErrors.mapsUrl = "The link must start with https://.";
  let customerId = opt(form.get("customerId"), 60);
  if (customerId && !(await prisma.customer.findUnique({ where: { id: customerId }, select: { id: true } }))) customerId = null;
  if (Object.keys(fieldErrors).length) return { error: "Please fix the highlighted fields.", fieldErrors };

  let geoAccuracy = opt(form.get("geoAccuracy"), 20);
  if (geoAccuracy && !(geoAccuracy in GEO_ACCURACY)) geoAccuracy = null;
  if (lat === null) geoAccuracy = "none";
  const data = {
    name,
    title: opt(form.get("title"), 300),
    city: opt(form.get("city"), 80),
    district: opt(form.get("district"), 80),
    address: opt(form.get("address"), 500),
    phone,
    contact: opt(form.get("contact"), 120),
    lat,
    lng,
    geoAccuracy,
    geoSource: opt(form.get("geoSource"), 40),
    mapsUrl,
    notes: opt(form.get("notes"), 4000),
    active: form.get("active") === "on",
    customerId,
  };

  if (id) {
    const prev = await prisma.dealer.findUnique({ where: { id }, select: { customerId: true, customerMatch: true } });
    if (!prev) return { error: "Dealer not found." };
    await prisma.dealer.update({ where: { id }, data: { ...data, customerMatch: prev.customerId === customerId ? prev.customerMatch : customerId ? "manual" : null } });
  } else {
    await prisma.dealer.create({ data: { ...data, customerMatch: customerId ? "manual" : null } });
  }
  revalidatePath("/dealers");
  redirect("/dealers");
}

export async function deleteDealer(form: FormData) {
  await requireAdmin();
  const id = opt(form.get("id"));
  if (id) await prisma.dealer.delete({ where: { id } }).catch(() => null);
  revalidatePath("/dealers");
  redirect("/dealers");
}

/** Find a location from an address (local province center data; no external service calls) */
export async function geocodeDealerAddress(parts: { address?: string; district?: string; city?: string }) {
  await requireAdmin();
  const clean = (s?: string) => (s ?? "").trim().slice(0, 300);
  const a = clean(parts.address), d = clean(parts.district), c = clean(parts.city);
  const tries = [[a, d, c], [d, c], [c]].map((p) => p.filter(Boolean).join(", ")).filter((s, i, arr) => s && arr.indexOf(s) === i);
  for (const t of tries) {
    const g = await geocodeAddress(`${t}, Türkiye`);
    if (g) return { ok: true as const, lat: g.lat, lng: g.lng, display: g.display, accuracy: t === tries[0] && a ? g.level : "city" };
  }
  return { ok: false as const, error: "The address could not be found on the map. You can pick the location manually by clicking the map." };
}

/** Search CRM customers to link a dealer to */
export async function searchCustomersForDealer(q: string) {
  await requireAdmin();
  const s = q.trim().slice(0, 100);
  if (s.length < 2) return [];
  const digits = s.replace(/\D/g, "");
  const rows = await prisma.customer.findMany({
    where: {
      OR: [
        { companyName: { contains: s, mode: "insensitive" } },
        { erpName: { contains: s, mode: "insensitive" } },
        ...(digits.length >= 4 ? [{ erpPhone: { contains: digits } }, { erpPhone2: { contains: digits } }] : []),
      ],
    },
    select: { id: true, companyName: true, erpName: true, city: true },
    orderBy: { companyName: "asc" },
    take: 12,
  });
  return rows.map((r) => ({ id: r.id, name: r.erpName || r.companyName, city: r.city }));
}
