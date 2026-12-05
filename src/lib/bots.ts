/**
 * General bots that produce the reports in the demo CRM.
 * All fictional; reports are sample data refreshed nightly.
 */
export const DEFAULT_BOTS = [
  { slug: "crm-botu", name: "Sales Assistant", description: "Customer relations and sales consulting (demo replies)", color: "#4f46e5" },
  { slug: "pazar-arastirma", name: "Market Research", description: "Market and competitor research reports", color: "#0ea5e9" },
  { slug: "seo-analiz", name: "SEO Analyst", description: "Site audit, SEO and growth reports", color: "#16a34a" },
  { slug: "ihale-takip", name: "Tender Tracker", description: "Public tender eligibility analyses", color: "#2563eb" },
  { slug: "tesvik-takip", name: "Incentives Tracker", description: "Grants, incentives and support radar", color: "#d97706" },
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
