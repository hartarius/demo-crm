"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, useMap, useMapEvents } from "react-leaflet";
import { TR_CENTER } from "@/lib/dealer-meta";
import { MAP_BG, TR_BOUNDS, TR_FIT, TurkeyProvinces } from "./TurkeyProvinces";

const icon = L.divIcon({
  className: "dealer-pin",
  html: `<svg width="36" height="36" viewBox="0 0 24 24" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))"><path fill="#4f46e5" stroke="white" stroke-width="1.6" d="M12 1.8a7.6 7.6 0 0 0-7.6 7.6c0 5.5 7.6 12.8 7.6 12.8s7.6-7.3 7.6-12.8A7.6 7.6 0 0 0 12 1.8z"/><circle cx="12" cy="9.4" r="2.9" fill="white"/></svg>`,
  iconSize: [36, 36],
  iconAnchor: [18, 34],
});

type LL = { lat: number; lng: number } | null;

function Clicks({ onPick }: { onPick: (p: { lat: number; lng: number }) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

function Recenter({ value, version }: { value: LL; version: number }) {
  const map = useMap();
  useEffect(() => {
    if (value) map.flyTo([value.lat, value.lng], Math.max(map.getZoom(), 10), { duration: 0.8 });
    // only for changes coming from outside (find from address)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);
  return null;
}

function FitTurkey({ skip }: { skip: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (!skip) map.fitBounds(TR_FIT, { padding: [12, 12], animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export default function DealerPickMap({ value, version, onPick }: { value: LL; version: number; onPick: (p: { lat: number; lng: number }) => void }) {
  return (
    <MapContainer
      center={value ? [value.lat, value.lng] : TR_CENTER}
      zoom={value ? 9 : 5.5}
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
      <TurkeyProvinces picker />
      <FitTurkey skip={!!value} />
      <Clicks onPick={onPick} />
      <Recenter value={value} version={version} />
      {value && (
        <Marker
          position={[value.lat, value.lng]}
          icon={icon}
          draggable
          eventHandlers={{ dragend: (e) => { const p = (e.target as L.Marker).getLatLng(); onPick({ lat: p.lat, lng: p.lng }); } }}
        />
      )}
    </MapContainer>
  );
}
