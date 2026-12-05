import ExcelJS from "exceljs";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { loadDealers } from "@/lib/dealers";
import { accuracyMeta } from "@/lib/dealer-meta";
import { isoDay } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Yetkisiz", { status: 401 });
  const dealers = await loadDealers(prisma);
  const wb = new ExcelJS.Workbook();
  wb.creator = "Demo CRM";
  const ws = wb.addWorksheet("Bayiler", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Bayi", key: "name", width: 28 },
    { header: "Ünvan", key: "title", width: 36 },
    { header: "İl", key: "city", width: 14 },
    { header: "İlçe", key: "district", width: 16 },
    { header: "Adres", key: "address", width: 48 },
    { header: "Telefon", key: "phone", width: 17 },
    { header: "Yetkili", key: "contact", width: 20 },
    { header: "Durum", key: "active", width: 9 },
    { header: "Enlem", key: "lat", width: 11 },
    { header: "Boylam", key: "lng", width: 11 },
    { header: "Konum doğruluğu", key: "acc", width: 16 },
    { header: "Google Haritalar", key: "maps", width: 18 },
    { header: "CRM müşterisi", key: "customer", width: 32 },
    { header: "Toplam ciro (TL)", key: "total", width: 16 },
    { header: "Fatura sayısı", key: "count", width: 12 },
    { header: "Son alım", key: "last", width: 12 },
    { header: "Notlar", key: "notes", width: 50 },
  ];
  for (const d of dealers) {
    ws.addRow({
      name: d.name, title: d.title, city: d.city, district: d.district, address: d.address, phone: d.phone, contact: d.contact,
      active: d.active ? "Aktif" : "Pasif", lat: d.lat, lng: d.lng, acc: accuracyMeta(d.geoAccuracy).label,
      maps: d.mapsUrl ? { text: "Aç", hyperlink: d.mapsUrl } : d.lat != null ? { text: "Aç", hyperlink: `https://www.google.com/maps?q=${d.lat},${d.lng}` } : null,
      customer: d.customer?.name ?? null, total: d.customer?.total ?? null, count: d.customer?.count ?? null,
      last: d.customer?.last ? new Date(d.customer.last) : null, notes: d.notes,
    });
  }
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4F46E5" } };
  ws.getColumn("total").numFmt = "#,##0.00";
  ws.getColumn("last").numFmt = "dd.mm.yyyy";
  ws.getColumn("maps").font = { color: { argb: "FF2563EB" }, underline: true };
  ws.autoFilter = { from: "A1", to: "Q1" };
  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="bayiler-${isoDay(new Date())}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
