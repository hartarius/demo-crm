"use client";

import "leaflet/dist/leaflet.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.css";
import "react-leaflet-cluster/dist/assets/MarkerCluster.Default.css";
import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import L from "leaflet";
import { MapContainer, Marker, Popup, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import { TR_CENTER, accuracyMeta, type DealerDTO } from "@/lib/dealer-meta";
import { MAP_BG, TR_BOUNDS, TR_FIT, TurkeyProvinces, ilBounds } from "./TurkeyProvinces";
import { fmtDateShort, fmtTRY } from "@/lib/format";

const iconCache = new Map<string, L.DivIcon>();
function pinIcon(color: string, selected: boolean) {
  const key = `${color}|${selected}`;
  let ic = iconCache.get(key);
  if (!ic) {
    const size = selected ? 38 : 30;
    ic = L.divIcon({
      className: "dealer-pin",
      html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))"><path fill="${color}" stroke="white" stroke-width="1.6" d="M12 1.8a7.6 7.6 0 0 0-7.6 7.6c0 5.5 7.6 12.8 7.6 12.8s7.6-7.3 7.6-12.8A7.6 7.6 0 0 0 12 1.8z"/><circle cx="12" cy="9.4" r="2.9" fill="white"/></svg>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size - 2],
      popupAnchor: [0, -size + 6],
    });
    iconCache.set(key, ic);
  }
  return ic;
}

function clusterIcon(cluster: { getChildCount(): number }) {
  const n = cluster.getChildCount();
  const size = n < 10 ? 34 : n < 50 ? 42 : 50;
  return L.divIcon({
    className: "dealer-cluster",
    html: `<div style="width:${size}px;height:${size}px;line-height:${size}px" class="rounded-full bg-brand-500/90 text-center text-sm font-semibold text-white shadow-lg shadow-brand-500/40 ring-4 ring-brand-500/25">${n}</div>`,
    iconSize: [size, size],
  });
}

function FlyTo({ target, markers }: { target: DealerDTO | null; markers: React.RefObject<Map<string, L.Marker>> }) {
  const map = useMap();
  useEffect(() => {
    if (!target || target.lat == null || target.lng == null) return;
    map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 10), { duration: 0.9 });
    const t = setTimeout(() => markers.current?.get(target.id)?.openPopup(), 850);
    return () => clearTimeout(t);
  }, [target, map, markers]);
  return null;
}

function FitBounds({ points, signal, city }: { points: [number, number][]; signal: string; city: string }) {
  const map = useMap();
  const first = useRef(true);
  useEffect(() => {
    const opts = { padding: [36, 36] as [number, number], maxZoom: 11, duration: first.current ? 1.1 : 0.8 };
    const ib = city ? ilBounds(city) : null;
    const target = ib
      ? ib
      : points.length > 1
        ? L.latLngBounds(points)
        : points.length === 1
          ? L.latLngBounds([points[0], points[0]]).pad(0.6)
          : L.latLngBounds(TR_FIT as L.LatLngBoundsLiteral);
    if (ib && points.length) target.extend(L.latLngBounds(points));
    // show all of Türkiye when there is no filter
    if (!ib && points.length > 8) target.extend(L.latLngBounds(TR_FIT as L.LatLngBoundsLiteral));
    // intro animation: all of Türkiye first, then glide to the dealers
    const t = setTimeout(() => map.flyToBounds(target, opts), first.current ? 450 : 0);
    first.current = false;
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signal, city]);
  return null;
}

export default function DealerMap({
  dealers,
  selected,
  onSelect,
  counts,
  city,
  onCity,
  canEdit = false,
}: {
  dealers: DealerDTO[];
  selected: DealerDTO | null;
  onSelect: (d: DealerDTO) => void;
  counts: Map<string, number>;
  city: string;
  onCity: (c: string) => void;
  canEdit?: boolean;
}) {
  const markers = useRef(new Map<string, L.Marker>());
  const located = useMemo(() => dealers.filter((d) => d.lat != null && d.lng != null), [dealers]);
  const points = useMemo(() => located.map((d) => [d.lat!, d.lng!] as [number, number]), [located]);
  const signal = located.map((d) => d.id).join(",");

  return (
    <MapContainer
      center={TR_CENTER}
      zoom={5.5}
      minZoom={5}
      maxZoom={13}
      zoomSnap={0.25}
      zoomDelta={0.5}
      wheelPxPerZoomLevel={110}
      maxBounds={TR_BOUNDS}
      maxBoundsViscosity={0.85}
      scrollWheelZoom
      attributionControl={false}
      className="dealer-map h-full w-full"
      style={{ background: MAP_BG }}
    >
      <TurkeyProvinces counts={counts} active={city} onProvinceClick={onCity} />
      <FitBounds points={points} signal={signal} city={city} />
      <FlyTo target={selected} markers={markers} />
      <MarkerClusterGroup chunkedLoading iconCreateFunction={clusterIcon} showCoverageOnHover={false} maxClusterRadius={45} spiderfyOnMaxZoom>
        {located.map((d) => {
          const m = accuracyMeta(d.geoAccuracy);
          return (
            <Marker
              key={d.id}
              position={[d.lat!, d.lng!]}
              icon={pinIcon(d.active ? m.color : "#a1a1aa", selected?.id === d.id)}
              eventHandlers={{ click: () => onSelect(d) }}
              ref={(r) => { if (r) markers.current.set(d.id, r); else markers.current.delete(d.id); }}
            >
              <Popup minWidth={240} maxWidth={300}>
                <DealerPopup d={d} canEdit={canEdit} />
              </Popup>
            </Marker>
          );
        })}
      </MarkerClusterGroup>
    </MapContainer>
  );
}

function DealerPopup({ d, canEdit }: { d: DealerDTO; canEdit: boolean }) {
  const m = accuracyMeta(d.geoAccuracy);
  return (
    <div className="space-y-2 text-[13px] leading-snug text-zinc-800">
      <div>
        <div className="text-sm font-semibold text-zinc-900">{d.name}</div>
        {d.title && d.title !== d.name && <div className="text-xs text-zinc-500">{d.title}</div>}
      </div>
      <div className="text-xs text-zinc-600">
        {[d.district, d.city].filter(Boolean).join(" / ")}
        {d.address && <div className="mt-0.5 text-zinc-500">{d.address}</div>}
      </div>
      {(d.phone || d.contact) && (
        <div className="text-xs">
          {d.contact && <span className="text-zinc-600">{d.contact} · </span>}
          {d.phone && <a href={`tel:${d.phone.replace(/[^\d+]/g, "")}`} className="font-medium text-brand-600">{d.phone}</a>}
        </div>
      )}
      <div className="flex items-center gap-1.5 text-[11px] text-zinc-500" title={m.hint}>
        <span className="inline-block h-2 w-2 rounded-full" style={{ background: m.color }} /> Location: {m.label}
      </div>
      {d.customer ? (
        <div className="rounded-lg bg-zinc-50 p-2 text-xs ring-1 ring-zinc-200">
          <div className="mb-1 font-medium text-zinc-700">Sales summary</div>
          <div className="grid grid-cols-3 gap-1 text-center">
            <div><div className="font-semibold text-zinc-900">{fmtTRY(d.customer.total)}</div><div className="text-[10px] text-zinc-500">Total turnover</div></div>
            <div><div className="font-semibold text-zinc-900">{d.customer.count}</div><div className="text-[10px] text-zinc-500">Invoices</div></div>
            <div><div className="font-semibold text-zinc-900">{d.customer.last ? fmtDateShort(d.customer.last) : "—"}</div><div className="text-[10px] text-zinc-500">Last purchase</div></div>
          </div>
          <Link href={`/customers/${d.customer.id}`} className="mt-2 block truncate text-center font-medium text-brand-600 hover:underline">{d.customer.name} →</Link>
        </div>
      ) : (
        <div className="text-[11px] italic text-zinc-400">Not matched to a CRM customer</div>
      )}
      <div className="flex gap-3 pt-1 text-xs">
        {canEdit && <Link href={`/dealers/${d.id}/edit`} className="font-medium text-zinc-700 hover:text-brand-600">Edit</Link>}
        {d.mapsUrl && <a href={d.mapsUrl} target="_blank" rel="noreferrer" className="font-medium text-zinc-700 hover:text-brand-600">Google Maps</a>}
        {d.lat != null && <a href={`https://www.google.com/maps/dir/?api=1&destination=${d.lat},${d.lng}`} target="_blank" rel="noreferrer" className="font-medium text-zinc-700 hover:text-brand-600">Directions</a>}
      </div>
    </div>
  );
}
