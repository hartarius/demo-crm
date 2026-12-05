/** Pure definitions also used client-side by the dealer map */
export const GEO_ACCURACY: Record<string, { label: string; color: string; hint: string }> = {
  exact: { label: "Exact", color: "#16a34a", hint: "Verified against the business listing on Google Maps" },
  probable: { label: "Probable", color: "#2563eb", hint: "Likely match on Google Maps" },
  approximate: { label: "Approximate", color: "#f59e0b", hint: "Found from the address (neighborhood/street level)" },
  city: { label: "City center", color: "#9333ea", hint: "Only the district/province center is known" },
  manual: { label: "Picked manually", color: "#4f46e5", hint: "Marked manually on the map" },
  none: { label: "No location", color: "#71717a", hint: "Location unknown" },
};

export function accuracyMeta(a: string | null | undefined) {
  return GEO_ACCURACY[a ?? "none"] ?? GEO_ACCURACY.none;
}

export type DealerDTO = {
  id: string;
  name: string;
  title: string | null;
  city: string | null;
  district: string | null;
  address: string | null;
  phone: string | null;
  contact: string | null;
  lat: number | null;
  lng: number | null;
  geoAccuracy: string | null;
  mapsUrl: string | null;
  notes: string | null;
  active: boolean;
  customer: { id: string; name: string; count: number; total: number; last: string | null } | null;
};

/** Turkish-diacritics-insensitive search key (client) — province names remain Turkish */
export function foldTr(s: string | null | undefined): string {
  return (s ?? "")
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export const TR_CENTER: [number, number] = [39.0, 35.2];
