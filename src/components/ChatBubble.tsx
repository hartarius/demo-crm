"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Bot, MessageCircle, Send, X } from "lucide-react";

type Msg = { id: string; role: "user" | "bot"; text: string; page: string | null; createdAt: string };

const MAX = 2000;
const OPEN_POLL_MS = 3000;
const CLOSED_POLL_MS = 20000;
const SUGGESTIONS = [
  "Where can I see a customer's past purchases?",
  "Which products did we sell the most in the last 6 months?",
  "Which supplier did we buy from the most this month?",
];

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" });
}

export function ChatBubble({ user }: { user: { id: string; name: string } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unread, setUnread] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const seenKey = `demo-chat-seen-${user.id}`;

  useEffect(() => {
    const h = () => setOpen(true);
    window.addEventListener("crm-chat-open", h);
    return () => window.removeEventListener("crm-chat-open", h);
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/chat", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { messages: Msg[] };
      setMessages(data.messages);
      setLoaded(true);
    } catch {
      /* network error */
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, open ? OPEN_POLL_MS : CLOSED_POLL_MS);
    return () => clearInterval(id);
  }, [open, load]);

  const lastBot = [...messages].reverse().find((m) => m.role === "bot");
  useEffect(() => {
    if (!lastBot) { setUnread(false); return; }
    if (open) {
      localStorage.setItem(seenKey, lastBot.createdAt);
      setUnread(false);
    } else {
      const seen = localStorage.getItem(seenKey);
      setUnread(!seen || seen < lastBot.createdAt);
    }
  }, [lastBot?.id, open, seenKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open) listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, open]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 150);
  }, [open]);

  async function submit(value = text) {
    const t = value.trim();
    if (sending || !t) return;
    if (t.length > MAX) { setError(`Messages can be at most ${MAX} characters.`); return; }
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: t, page: pathname }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? "The message could not be sent."); return; }
      setText("");
      await load();
    } catch {
      setError("Connection error; the message could not be sent.");
    } finally {
      setSending(false);
    }
  }

  const canSend = !sending && !!text.trim();

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            key="panel"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            role="dialog"
            aria-label="Sales Assistant chat"
            className="fixed inset-x-2 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] top-16 z-50 flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl shadow-zinc-900/20 dark:border-zinc-800 dark:bg-zinc-900 sm:inset-x-auto sm:right-4 sm:top-auto sm:h-[34rem] sm:max-h-[calc(100vh-10rem)] sm:w-[24rem] lg:bottom-24 lg:right-6"
          >
            <header className="flex items-center gap-3 bg-gradient-to-br from-brand-500 to-brand-600 px-4 py-3 text-white">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-white/20"><Bot className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1 leading-tight">
                <div className="text-sm font-semibold">Sales Assistant</div>
                <div className="text-[11px] text-white/80">Advice and guidance · demo replies</div>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 hover:bg-white/15" aria-label="Close"><X className="h-5 w-5" /></button>
            </header>

            <div ref={listRef} className="relative flex-1 space-y-3 overflow-y-auto bg-zinc-50 px-3 py-4 dark:bg-zinc-950/60">
              <BotBubble text={`Hi ${user.name.split(" ")[0]}! I'm the **Sales Assistant**. I can help you find the page you're looking for and answer questions about customers, sales, purchases and suppliers. Since this is a demo, I reply with a canned response.`} />
              {loaded && messages.length === 0 && (
                <div className="flex flex-wrap gap-2 pl-9">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => submit(s)} disabled={sending} className="rounded-full border border-brand-200 bg-white px-3 py-1 text-left text-xs text-brand-700 hover:bg-brand-50 dark:border-brand-500/30 dark:bg-zinc-900 dark:text-brand-300">
                      {s}
                    </button>
                  ))}
                </div>
              )}
              {messages.map((m) =>
                m.role === "bot" ? (
                  <BotBubble key={m.id} text={m.text} time={timeLabel(m.createdAt)} />
                ) : (
                  <div key={m.id} className="flex flex-col items-end">
                    <div className="max-w-[85%] space-y-1.5">
                      <div className="whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-brand-500 px-3 py-2 text-sm text-white shadow-sm">{m.text}</div>
                    </div>
                    <div className="mt-1 text-[10px] text-zinc-400">{timeLabel(m.createdAt)}</div>
                  </div>
                ),
              )}
            </div>

            <form
              onSubmit={(e) => { e.preventDefault(); submit(); }}
              className="border-t border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900"
            >
              {error && <div className="mb-2 rounded-lg bg-red-50 px-2 py-1 text-xs text-red-700 dark:bg-red-950/50 dark:text-red-300">{error}</div>}
              <div className="flex items-end gap-1.5">
                <textarea
                  ref={inputRef}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); } }}
                  rows={1}
                  maxLength={MAX}
                  placeholder="Write a message…"
                  className="input max-h-32 min-h-[2.5rem] flex-1 resize-none text-base sm:text-sm"
                  aria-label="Message"
                />
                <button type="submit" disabled={!canSend} className="btn-primary h-10 w-10 shrink-0 rounded-xl p-0" aria-label="Send">
                  <Send className="h-4 w-4" />
                </button>
              </div>
              {text.length > MAX - 200 && <div className="mt-1 text-right text-[10px] text-zinc-400">{text.length}/{MAX}</div>}
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        onClick={() => setOpen((o) => !o)}
        whileTap={{ scale: 0.92 }}
        className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 z-50 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-lg shadow-brand-500/40 ring-4 ring-white/60 transition hover:shadow-xl dark:ring-zinc-950/60 lg:bottom-6 lg:right-6"
        aria-label={open ? "Close chat" : "Write to the Sales Assistant"}
        title="Sales Assistant"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {unread && !open && <span className="absolute right-0.5 top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-red-500 dark:border-zinc-950" aria-label="Unread reply" />}
      </motion.button>
    </>
  );
}

function Avatar() {
  return (
    <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white">
      <Bot className="h-4 w-4" />
    </div>
  );
}

function BotBubble({ text, time }: { text: string; time?: string }) {
  return (
    <div className="flex items-end gap-2">
      <Avatar />
      <div className="max-w-[85%] space-y-1.5">
        <div className="prose prose-sm prose-zinc max-w-none break-words rounded-2xl rounded-bl-md bg-white px-3 py-2 shadow-sm dark:prose-invert dark:bg-zinc-800 prose-p:my-1 prose-ul:my-1 prose-ol:my-1 prose-li:my-0 prose-a:text-brand-600 dark:prose-a:text-brand-400 prose-table:text-xs">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              a: ({ href, children, ...props }) => (
                <a href={href} {...props} target={href?.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">{children}</a>
              ),
              img: ({ alt }) => <span className="text-xs text-zinc-400">[image: {alt}]</span>,
            }}
          >
            {text}
          </ReactMarkdown>
        </div>
        {time && <div className="text-[10px] text-zinc-400">Sales Assistant · {time}</div>}
      </div>
    </div>
  );
}
