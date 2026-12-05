/** Bayi haritası için istemci tarafında da kullanılan saf tanımlar */
export const GEO_ACCURACY: Record<string, { label: string; color: string; hint: string }> = {
  exact: { label: "Kesin", color: "#16a34a", hint: "Google Haritalar'da işletme kaydıyla doğrulandı" },
  probable: { label: "Olası", color: "#2563eb", hint: "Google Haritalar'da olası eşleşme" },
  approximate: { label: "Yaklaşık", color: "#f59e0b", hint: "Adresten bulundu (mahalle/sokak düzeyi)" },
  city: { label: "İlçe merkezi", color: "#9333ea", hint: "Yalnızca ilçe/il merkezi biliniyor" },
  manual: { label: "Elle seçildi", color: "#4f46e5", hint: "Haritadan elle işaretlendi" },
  none: { label: "Konum yok", color: "#71717a", hint: "Konum bilinmiyor" },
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

/** Türkçe duyarlı arama anahtarı (istemci) */
export function foldTr(s: string | null | undefined): string {
  return (s ?? "")
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export const TR_CENTER: [number, number] = [39.0, 35.2];
