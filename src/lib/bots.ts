/**
 * Demo CRM'de raporları temsil eden genel botlar.
 * Hepsi kurgusaldır; raporlar örnek veri olarak gece yenilenir.
 */
export const DEFAULT_BOTS = [
  { slug: "crm-botu", name: "Satış Asistanı", description: "Müşteri ilişkileri ve satış danışmanlığı (demo yanıtlar)", color: "#4f46e5" },
  { slug: "pazar-arastirma", name: "Pazar Araştırma", description: "Pazar ve rakip araştırma raporları", color: "#0ea5e9" },
  { slug: "seo-analiz", name: "SEO Analiz", description: "Site denetimi, SEO ve büyüme raporları", color: "#16a34a" },
  { slug: "ihale-takip", name: "İhale Takip", description: "Kamu ihale uygunluk analizleri", color: "#2563eb" },
  { slug: "tesvik-takip", name: "Teşvik Takip", description: "Destek, hibe ve teşvik radarı", color: "#d97706" },
] as const;

export function normalizeName(value: string): string {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u")
    .replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export function slugify(value: string): string {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i").replace(/ğ/g, "g").replace(/ü/g, "u")
    .replace(/ş/g, "s").replace(/ö/g, "o").replace(/ç/g, "c")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
    .slice(0, 48);
}
