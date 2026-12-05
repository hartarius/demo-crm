import ExcelJS from "exceljs";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { loadDealers } from "@/lib/dealers";
import { accuracyMeta } from "@/lib/dealer-meta";
import { isoDay } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const dealers = await loadDealers(prisma);
  const wb = new ExcelJS.Workbook();
  wb.creator = "Demo CRM";
  const ws = wb.addWorksheet("Dealers", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Dealer", key: "name", width: 28 },
    { header: "Title", key: "title", width: 36 },
    { header: "Province", key: "city", width: 14 },
    { header: "District", key: "district", width: 16 },
    { header: "Address", key: "address", width: 48 },
    { header: "Phone", key: "phone", width: 17 },
    { header: "Contact", key: "contact", width: 20 },
    { header: "Status", key: "active", width: 9 },
    { header: "Latitude", key: "lat", width: 11 },
    { header: "Longitude", key: "lng", width: 11 },
    { header: "Location accuracy", key: "acc", width: 16 },
    { header: "Google Maps", key: "maps", width: 18 },
    { header: "CRM customer", key: "customer", width: 32 },
    { header: "Total turnover (TRY)", key: "total", width: 16 },
    { header: "Invoices", key: "count", width: 12 },
    { header: "Last purchase", key: "last", width: 12 },
    { header: "Notes", key: "notes", width: 50 },
  ];
  for (const d of dealers) {
    ws.addRow({
      name: d.name, title: d.title, city: d.city, district: d.district, address: d.address, phone: d.phone, contact: d.contact,
      active: d.active ? "Active" : "Inactive", lat: d.lat, lng: d.lng, acc: accuracyMeta(d.geoAccuracy).label,
      maps: d.mapsUrl ? { text: "Open", hyperlink: d.mapsUrl } : d.lat != null ? { text: "Open", hyperlink: `https://www.google.com/maps?q=${d.lat},${d.lng}` } : null,
      customer: d.customer?.name ?? null, total: d.customer?.total ?? null, count: d.customer?.count ?? null,
      last: d.customer?.last ? new Date(d.customer.last) : null, notes: d.notes,
    });
  }
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4F46E5" } };
  ws.getColumn("total").numFmt = "#,##0.00";
  ws.getColumn("last").numFmt = "mm/dd/yyyy";
  ws.getColumn("maps").font = { color: { argb: "FF2563EB" }, underline: true };
  ws.autoFilter = { from: "A1", to: "Q1" };
  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="dealers-${isoDay(new Date())}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
