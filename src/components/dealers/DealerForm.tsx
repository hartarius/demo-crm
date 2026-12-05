"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { Crosshair, Link2, Loader2, LocateFixed, Save, X } from "lucide-react";
import { geocodeDealerAddress, saveDealer, searchCustomersForDealer, type DealerFormState } from "@/app/(app)/dealers/actions";
import { accuracyMeta } from "@/lib/dealer-meta";

const DealerPickMap = dynamic(() => import("./DealerPickMap"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" /></div>,
});

export type DealerFormValues = {
  id?: string;
  name?: string;
  title?: string | null;
  city?: string | null;
  district?: string | null;
  address?: string | null;
  phone?: string | null;
  contact?: string | null;
  lat?: number | null;
  lng?: number | null;
  geoAccuracy?: string | null;
  geoSource?: string | null;
  mapsUrl?: string | null;
  notes?: string | null;
  active?: boolean;
  customer?: { id: string; name: string } | null;
};

function Err({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{msg}</p> : null;
}

export function DealerForm({ initial = {}, cities = [] }: { initial?: DealerFormValues; cities?: string[] }) {
  const [state, action, pending] = useActionState<DealerFormState, FormData>(saveDealer, {});
  const fe = state.fieldErrors ?? {};
  const [pos, setPos] = useState(initial.lat != null && initial.lng != null ? { lat: initial.lat, lng: initial.lng } : null);
  const [acc, setAcc] = useState(initial.geoAccuracy ?? (initial.lat != null ? "approximate" : "none"));
  const [src, setSrc] = useState(initial.geoSource ?? "");
  const [version, setVersion] = useState(0);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const [geoPending, startGeo] = useTransition();
  const [addr, setAddr] = useState({ address: initial.address ?? "", district: initial.district ?? "", city: initial.city ?? "" });

  const [customer, setCustomer] = useState(initial.customer ?? null);
  const [cq, setCq] = useState("");
  const [results, setResults] = useState<{ id: string; name: string; city: string | null }[]>([]);
  useEffect(() => {
    if (cq.trim().length < 2) { setResults([]); return; }
    const t = setTimeout(() => { searchCustomersForDealer(cq).then(setResults).catch(() => setResults([])); }, 250);
    return () => clearTimeout(t);
  }, [cq]);

  const pick = (p: { lat: number; lng: number }) => {
    setPos({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) });
    setAcc("manual");
    setSrc("manual");
    setGeoMsg(null);
  };
  const findAddress = () =>
    startGeo(async () => {
      setGeoMsg(null);
      const r = await geocodeDealerAddress(addr);
      if (r.ok) {
        setPos({ lat: +r.lat.toFixed(6), lng: +r.lng.toFixed(6) });
        setAcc(r.accuracy);
        setSrc("province-center");
        setVersion((v) => v + 1);
        setGeoMsg(`Found: ${r.display}`);
      } else setGeoMsg(r.error);
    });
  const m = accuracyMeta(acc);

  return (
    <form action={action} className="grid gap-4 lg:grid-cols-2">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="lat" value={pos?.lat ?? ""} />
      <input type="hidden" name="lng" value={pos?.lng ?? ""} />
      <input type="hidden" name="geoAccuracy" value={pos ? acc : "none"} />
      <input type="hidden" name="geoSource" value={src} />
      <input type="hidden" name="customerId" value={customer?.id ?? ""} />

      <div className="card grid content-start gap-4 p-5 sm:grid-cols-2 sm:p-6">
        <div className="sm:col-span-2">
          <label className="label" htmlFor="name">Dealer name *</label>
          <input id="name" name="name" required defaultValue={initial.name} className="input text-base" placeholder="E.g. Specimen Auto" />
          <Err msg={fe.name} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="title">Title</label>
          <input id="title" name="title" defaultValue={initial.title ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="contact">Contact</label>
          <input id="contact" name="contact" defaultValue={initial.contact ?? ""} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="phone">Phone</label>
          <input id="phone" name="phone" defaultValue={initial.phone ?? ""} className="input" inputMode="tel" placeholder="0555 000 00 00" />
          <Err msg={fe.phone} />
        </div>
        <div>
          <label className="label" htmlFor="city">Province</label>
          <input id="city" name="city" list="dealer-cities" value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} className="input" />
          <datalist id="dealer-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist>
        </div>
        <div>
          <label className="label" htmlFor="district">District</label>
          <input id="district" name="district" value={addr.district} onChange={(e) => setAddr({ ...addr, district: e.target.value })} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="address">Address</label>
          <textarea id="address" name="address" rows={2} value={addr.address} onChange={(e) => setAddr({ ...addr, address: e.target.value })} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Linked CRM customer</label>
          {customer ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm ring-1 ring-brand-200 dark:bg-brand-500/10 dark:ring-brand-500/30">
              <span className="flex min-w-0 items-center gap-2"><Link2 className="h-4 w-4 shrink-0 text-brand-600" /><span className="truncate">{customer.name}</span></span>
              <button type="button" onClick={() => setCustomer(null)} className="rounded p-1 text-zinc-500 hover:text-zinc-800" aria-label="Remove link"><X className="h-4 w-4" /></button>
            </div>
          ) : (
            <div className="relative">
              <input value={cq} onChange={(e) => setCq(e.target.value)} className="input" placeholder="Search by customer name or phone…" />
              {results.length > 0 && (
                <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-60 overflow-y-auto rounded-xl border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
                  {results.map((r) => (
                    <button type="button" key={r.id} onClick={() => { setCustomer({ id: r.id, name: r.name }); setCq(""); setResults([]); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800">
                      {r.name} {r.city && <span className="text-xs text-zinc-500">· {r.city}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <p className="mt-1 text-xs text-zinc-400">The map&apos;s sales summary is calculated from this customer&apos;s invoices.</p>
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="mapsUrl">Google Maps link</label>
          <input id="mapsUrl" name="mapsUrl" defaultValue={initial.mapsUrl ?? ""} className="input" placeholder="https://maps.google.com/…" />
          <Err msg={fe.mapsUrl} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="notes">Notes</label>
          <textarea id="notes" name="notes" rows={3} defaultValue={initial.notes ?? ""} className="input" />
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="active" defaultChecked={initial.active ?? true} className="h-4 w-4 accent-brand-500" /> Active dealer (shown on the map by default)
        </label>
      </div>

      <div className="card flex flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-medium">Location</div>
            <div className="text-xs text-zinc-500">Click the map or drag the pin.</div>
          </div>
          <button type="button" onClick={findAddress} disabled={geoPending || !(addr.address || addr.district || addr.city)} className="btn-secondary">
            {geoPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />} Find from address
          </button>
        </div>
        <div className="relative isolate h-[45vh] min-h-72 overflow-hidden rounded-xl ring-1 ring-zinc-200 dark:ring-zinc-800 lg:h-auto lg:flex-1">
          <DealerPickMap value={pos} version={version} onPick={pick} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
          <span className="flex items-center gap-1.5"><Crosshair className="h-3.5 w-3.5" /> {pos ? `${pos.lat}, ${pos.lng}` : "No location picked"}</span>
          {pos && (
            <span className="flex items-center gap-2">
              <span className="flex items-center gap-1" title={m.hint}><span className="h-2 w-2 rounded-full" style={{ background: m.color }} /> {m.label}</span>
              <button type="button" onClick={() => { setPos(null); setAcc("none"); setSrc(""); }} className="text-zinc-400 hover:text-red-600">Clear location</button>
            </span>
          )}
        </div>
        {geoMsg && <p className="text-xs text-zinc-500">{geoMsg}</p>}
        <Err msg={fe.lat} />
      </div>

      {state.error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300 lg:col-span-2">{state.error}</p>}
      <div className="flex justify-end gap-2 lg:col-span-2">
        <button className="btn-primary" disabled={pending}>
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
        </button>
      </div>
    </form>
  );
}
