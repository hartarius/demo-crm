"use client";

import { MessageCircle } from "lucide-react";

/** For read-only users: opens the Sales Assistant chat instead of an edit form. */
export function ChatHint({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("crm-chat-open"))}
      className={`inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-brand-600 ${className}`}
    >
      <MessageCircle className="h-3.5 w-3.5" /> Ask the Sales Assistant for changes
    </button>
  );
}
