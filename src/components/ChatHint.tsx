"use client";

import { MessageCircle } from "lucide-react";

/** Salt okunur kullanıcılar için: düzenleme yerine Satış Asistanı sohbetini açar. */
export function ChatHint({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("crm-chat-open"))}
      className={`inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-brand-600 ${className}`}
    >
      <MessageCircle className="h-3.5 w-3.5" /> Değişiklik için Satış Asistanı&apos;na yazın
    </button>
  );
}
