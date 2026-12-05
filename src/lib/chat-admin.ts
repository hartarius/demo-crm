import { forbidden } from "next/navigation";
import { requireUser, type CurrentUser } from "./auth";

/** Bot sohbetleri yalnızca ADMIN içindir; diğer roller 403 alır (oturum yoksa /giris). */
export async function requireChatAdmin(): Promise<CurrentUser> {
  const me = await requireUser();
  if (me.role !== "ADMIN") forbidden();
  return me;
}
