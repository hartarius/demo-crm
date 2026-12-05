import { forbidden } from "next/navigation";
import { requireUser, type CurrentUser } from "./auth";

/** Bot chats are ADMIN-only; other roles get a 403 (no session → /login). */
export async function requireChatAdmin(): Promise<CurrentUser> {
  const me = await requireUser();
  if (me.role !== "ADMIN") forbidden();
  return me;
}
