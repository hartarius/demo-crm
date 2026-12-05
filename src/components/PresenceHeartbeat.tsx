"use client";

import { useEffect, useRef } from "react";
import { PRESENCE_HEARTBEAT_MS } from "@/lib/presence";

/** Giriş yapmış her sayfada görünürken ~30 sn'de bir heartbeat; gizlenince / çıkışta offline beacon. */
export function PresenceHeartbeat() {
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let cancelled = false;

    const send = (offline = false) => {
      if (cancelled) return;
      if (offline && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        const body = new Blob([JSON.stringify({ offline: true })], { type: "application/json" });
        navigator.sendBeacon("/api/presence?offline=1", body);
        return;
      }
      void fetch("/api/presence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offline }),
        keepalive: offline,
      }).catch(() => {});
    };

    const start = () => {
      if (timer.current) return;
      send(false);
      timer.current = setInterval(() => {
        if (document.visibilityState === "visible") send(false);
      }, PRESENCE_HEARTBEAT_MS);
    };

    const stop = () => {
      if (timer.current) {
        clearInterval(timer.current);
        timer.current = null;
      }
    };

    const onVis = () => {
      if (document.visibilityState === "visible") {
        send(false);
        start();
      } else {
        stop();
        // Sekme gizlenince hemen offline demiyoruz; 90 sn sonra düşer.
        // Kullanıcı sekmeyi kapatırsa pagehide beacon'ı çalışır.
      }
    };

    const onPageHide = () => send(true);
    const onFocus = () => send(false);

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("focus", onFocus);

    return () => {
      cancelled = true;
      stop();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  return null;
}
