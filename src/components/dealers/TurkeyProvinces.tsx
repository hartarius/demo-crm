"use client";

/**
 * Representative Türkiye map with no tile server: the 81 province borders (Natural Earth,
 * public domain, simplified, in-repo) are drawn as a Leaflet SVG layer. Province labels,
 * hover highlighting, dealer-count coloring (choropleth) and click-to-filter live here.
 */
import { useEffect, useRef } from "react";
import L from "leaflet";
import { useMap } from "react-leaflet";
import iller from "@/lib/geo/tr-iller.json";
import { foldTr } from "@/lib/dealer-meta";
import { EMPTY_FILL, choroColor } from "./choro";

type IlProps = { p: number; n: string; c: [number, number] };
type IlFeature = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon, IlProps>;
export const IL_GEO = iller as unknown as GeoJSON.FeatureCollection<GeoJSON.Polygon | GeoJSON.MultiPolygon, IlProps>;

/** Map bounds (Türkiye + a bit of sea) */
export const TR_BOUNDS: L.LatLngBoundsExpression = [[34.4, 24.0], [43.6, 46.6]];
export const TR_FIT: L.LatLngBoundsExpression = [[35.8, 25.7], [42.1, 44.8]];

export const MAP_BG = "radial-gradient(ellipse 80% 70% at 50% 45%, #1b1b20 0%, #0e0e11 60%, #09090b 100%)";

/** Find a province by name (Turkish-diacritics-insensitive) */
export function findIl(name: string | null | undefined): IlFeature | undefined {
  const k = foldTr(name);
  return k ? (IL_GEO.features as IlFeature[]).find((f) => foldTr(f.properties.n) === k) : undefined;
}
export function ilBounds(name: string | null | undefined): L.LatLngBounds | null {
  const f = findIl(name);
  return f ? L.geoJSON(f).getBounds() : null;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function TurkeyProvinces({
  counts,
  active,
  onProvinceClick,
  picker = false,
}: {
  counts?: Map<string, number>;
  active?: string;
  onProvinceClick?: (name: string) => void;
  picker?: boolean;
}) {
  const map = useMap();
  const layerRef = useRef<L.GeoJSON | null>(null);
  const labelsRef = useRef<L.LayerGroup | null>(null);
  const state = useRef({ counts, active, onProvinceClick });
  state.current = { counts, active, onProvinceClick };

  const countOf = (n: string) => state.current.counts?.get(foldTr(n)) ?? 0;
  const styleOf = (f: IlFeature, hover = false): L.PathOptions => {
    const n = countOf(f.properties.n);
    const isActive = !!state.current.active && foldTr(state.current.active) === foldTr(f.properties.n);
    const fill = picker ? (hover ? "#4a2414" : "#2a2a31") : choroColor(n);
    return {
      color: isActive ? "#ffc9a8" : hover ? "#ff7238" : picker ? "#45454f" : "#3a3a42",
      weight: isActive ? 2.4 : hover ? 2 : 0.8,
      fillColor: hover && !picker && n === 0 ? "#2f2f36" : fill,
      fillOpacity: hover ? 1 : 0.92,
      opacity: 1,
      className: "il-path",
    };
  };

  // Province layer (created once)
  useEffect(() => {
    if (!map.getPane("il-labels")) {
      const p = map.createPane("il-labels");
      p.style.zIndex = "450";
      p.style.pointerEvents = "none";
    }
    const layer = L.geoJSON(IL_GEO, {
      style: (f) => styleOf(f as IlFeature),
      bubblingMouseEvents: picker, // in picker mode, clicks pass through to the map (location picking)
      onEachFeature: (f, lyr) => {
        const props = (f as IlFeature).properties;
        const path = lyr as L.Path;
        path.on("add", () => {
          const el = path.getElement() as SVGElement | undefined;
          if (el) el.style.animationDelay = `${Math.round(((props.c[1] - 25.5) / 19.5) * 520)}ms`;
        });
        path.bindTooltip(() => {
          const n = countOf(props.n);
          return picker
            ? `<b>${esc(props.n)}</b>`
            : `<b>${esc(props.n)}</b><span class="il-tip-n">${n ? `${n} dealers` : "No dealers"}</span>`;
        }, { sticky: true, direction: "top", offset: [0, -8], className: "il-tip", opacity: 1 });
        path.on("mouseover", () => { path.setStyle(styleOf(f as IlFeature, true)); path.bringToFront(); });
        path.on("mouseout", () => path.setStyle(styleOf(f as IlFeature)));
        if (!picker) path.on("click", () => state.current.onProvinceClick?.(props.n));
      },
    }).addTo(map);
    layerRef.current = layer;

    const onZoom = () => {
      const z = map.getZoom();
      const c = map.getContainer();
      c.classList.toggle("il-z-xlo", z < 5.9);
      c.classList.toggle("il-z-lo", z < 6.6);
      c.classList.toggle("il-z-hi", z >= 8);
    };
    map.on("zoomend", onZoom);
    onZoom();
    return () => { map.off("zoomend", onZoom); layer.remove(); layerRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, picker]);

  // Colors and labels refresh when counts/selected province change
  const sig = `${active ?? ""}|${counts ? [...counts.entries()].map((e) => e.join(":")).join(",") : ""}`;
  useEffect(() => {
    layerRef.current?.eachLayer((l) => {
      const p = l as L.Path & { feature?: IlFeature };
      if (p.feature) p.setStyle(styleOf(p.feature));
    });
    labelsRef.current?.remove();
    const g = L.layerGroup();
    for (const f of IL_GEO.features as IlFeature[]) {
      const n = picker ? 0 : countOf(f.properties.n);
      const isActive = !!active && foldTr(active) === foldTr(f.properties.n);
      g.addLayer(L.marker(f.properties.c, {
        pane: "il-labels",
        interactive: false,
        keyboard: false,
        icon: L.divIcon({
          className: `il-label${n ? " il-has" : ""}${isActive ? " il-active" : ""}`,
          html: `<span>${esc(f.properties.n)}</span>${n ? `<b>${n}</b>` : ""}`,
          iconSize: [0, 0],
        }),
      }));
    }
    g.addTo(map);
    labelsRef.current = g;
    return () => { g.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig, map, picker]);

  return null;
}
