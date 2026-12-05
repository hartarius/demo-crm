"use client";

import { useCallback, useEffect, useState } from "react";
import { fmtDateTime } from "@/lib/format";
import { fmtRelativeTr, isOnline, PRESENCE_POLL_MS } from "@/lib/presence";
import { ResetPasswordButton } from "@/app/(app)/admin/forms";
import { setRole, toggleUser } from "@/app/(app)/admin/actions";

export type PresenceUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "MANAGER";
  active: boolean;
  lastLoginAt: string | null;
  lastSeenAt: string | null;
  isMe: boolean;
};

type PresencePayload = {
  users: { id: string; lastSeenAt: string | null; online: boolean; active: boolean }[];
};

function PresenceCell({ lastSeenAt, online }: { lastSeenAt: string | null; online: boolean }) {
  if (online) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden />
        <span className="chip bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">Online</span>
      </span>
    );
  }
  return (
    <span className="inline-flex flex-col gap-0.5">
      <span className="inline-flex items-center gap-1.5">
        <span className="h-2 w-2 shrink-0 rounded-full bg-zinc-400" aria-hidden />
        <span className="chip bg-zinc-200 text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300">Offline</span>
      </span>
      <span className="text-[11px] text-zinc-500" title={lastSeenAt ? fmtDateTime(lastSeenAt) : undefined}>
        Last seen: {fmtRelativeTr(lastSeenAt)}
      </span>
    </span>
  );
}

function AccountBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="chip bg-sky-50 text-sky-800 dark:bg-sky-500/10 dark:text-sky-300">Account: enabled</span>
  ) : (
    <span className="chip bg-zinc-200 text-zinc-600">Account: disabled</span>
  );
}

export function UsersPresenceTable({ initialUsers, demo = false }: { initialUsers: PresenceUser[]; demo?: boolean }) {
  const [users, setUsers] = useState(initialUsers);

  const merge = useCallback((payload: PresencePayload) => {
    const map = new Map(payload.users.map((u) => [u.id, u]));
    setUsers((prev) =>
      prev.map((u) => {
        const p = map.get(u.id);
        if (!p) return u;
        return { ...u, lastSeenAt: p.lastSeenAt, active: p.active };
      }),
    );
  }, []);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const res = await fetch("/api/presence", { cache: "no-store" });
        if (!res.ok || !alive) return;
        const data = (await res.json()) as PresencePayload;
        if (alive) merge(data);
      } catch {
        /* silent */
      }
    };
    const id = setInterval(tick, PRESENCE_POLL_MS);
    tick();
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [merge]);

  return (
    <>
      {/* Desktop table */}
      <div className="mt-5 hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="py-2 pr-3">Name</th>
              <th className="pr-3">Email</th>
              <th className="pr-3">Role</th>
              <th className="pr-3">Last sign-in</th>
              <th className="pr-3">Presence</th>
              <th className="pr-3">Account</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {users.map((u) => {
              const online = isOnline(u.lastSeenAt);
              return (
                <tr key={u.id} className={u.active ? "" : "opacity-50"}>
                  <td className="py-2.5 pr-3 font-medium">
                    {u.name}
                    {u.isMe && <span className="ml-1 text-xs text-zinc-400">(you)</span>}
                  </td>
                  <td className="pr-3 text-zinc-500">{u.email}</td>
                  <td className="pr-3">
                    {u.isMe ? (
                      <span className="chip bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">Admin</span>
                    ) : (
                      <form action={setRole} className="flex items-center gap-1">
                        <input type="hidden" name="id" value={u.id} />
                        <input type="hidden" name="role" value={u.role === "ADMIN" ? "MANAGER" : "ADMIN"} />
                        <span className="chip bg-zinc-100 dark:bg-zinc-800">{u.role === "ADMIN" ? "Admin" : "Manager"}</span>
                        <button className="text-xs text-zinc-400 hover:text-brand-600" disabled={demo} title={demo ? "Disabled in demo mode" : undefined}>change</button>
                      </form>
                    )}
                  </td>
                  <td className="pr-3 text-xs text-zinc-500">{fmtDateTime(u.lastLoginAt)}</td>
                  <td className="pr-3">
                    <PresenceCell lastSeenAt={u.lastSeenAt} online={online} />
                  </td>
                  <td className="pr-3">
                    <AccountBadge active={u.active} />
                  </td>
                  <td className="py-2 text-right">
                    {!u.isMe && (
                      <div className="flex items-start justify-end gap-1">
                        <ResetPasswordButton id={u.id} demo={demo} />
                        <form action={toggleUser}>
                          <input type="hidden" name="id" value={u.id} />
                          <button className="btn-ghost px-2 text-xs" disabled={demo} title={demo ? "Disabled in demo mode" : undefined}>{u.active ? "Disable" : "Enable"}</button>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Phone cards (390px) */}
      <ul className="mt-5 space-y-3 md:hidden">
        {users.map((u) => {
          const online = isOnline(u.lastSeenAt);
          return (
            <li key={u.id} className={`rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800 ${u.active ? "" : "opacity-50"}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-medium">
                    {u.name}
                    {u.isMe && <span className="ml-1 text-xs text-zinc-400">(you)</span>}
                  </p>
                  <p className="text-xs text-zinc-500">{u.email}</p>
                </div>
                <span className="chip bg-zinc-100 dark:bg-zinc-800">{u.role === "ADMIN" ? "Admin" : "Manager"}</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <PresenceCell lastSeenAt={u.lastSeenAt} online={online} />
                <AccountBadge active={u.active} />
              </div>
              <p className="mt-2 text-[11px] text-zinc-500">Last sign-in: {fmtDateTime(u.lastLoginAt)}</p>
              {!u.isMe && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {!u.isMe && u.role !== undefined && (
                    <form action={setRole}>
                      <input type="hidden" name="id" value={u.id} />
                      <input type="hidden" name="role" value={u.role === "ADMIN" ? "MANAGER" : "ADMIN"} />
                      <button className="btn-ghost min-h-11 px-3 text-xs" disabled={demo} title={demo ? "Disabled in demo mode" : undefined}>Change role</button>
                    </form>
                  )}
                  <ResetPasswordButton id={u.id} demo={demo} />
                  <form action={toggleUser}>
                    <input type="hidden" name="id" value={u.id} />
                    <button className="btn-ghost min-h-11 px-3 text-xs" disabled={demo} title={demo ? "Disabled in demo mode" : undefined}>{u.active ? "Disable account" : "Enable account"}</button>
                  </form>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
