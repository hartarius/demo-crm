import { prisma } from "./db";

/**
 * Chat bubble (Sales Assistant) shared logic — demo edition.
 * There is no external bot/webhook/email integration: when the user sends a message,
 * a canned demo reply is immediately written to the database as a bot message (see api/chat/route.ts).
 */
export const CHAT_MAX_TEXT = 2000;
export const CHAT_RATE_LIMIT = 20; // mesaj
export const CHAT_RATE_WINDOW_MS = 10 * 60_000; // 10 dakika
export const CHAT_BOT_SLUG = "crm-botu";

/** Canned bot reply written right after the user's message */
export const CHAT_DEMO_REPLY =
  "This is a public demo. In the real CRM this message goes to the Sales Assistant bot, which replies here.";

export type ChatUser = { id: string; name: string; email: string };

export function chatMessageView(m: {
  id: string; role: string; text: string; page: string | null; createdAt: Date;
}) {
  return {
    id: m.id, role: m.role, text: m.text, page: m.page, createdAt: m.createdAt.toISOString(),
  };
}

/** Returns the user's latest conversation, or creates one. */
export async function getOrCreateConversation(user: ChatUser) {
  const existing = await prisma.chatConversation.findFirst({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } });
  if (existing) {
    if (existing.userName !== user.name) {
      return prisma.chatConversation.update({ where: { id: existing.id }, data: { userName: user.name } });
    }
    return existing;
  }
  return prisma.chatConversation.create({ data: { userId: user.id, userName: user.name } });
}

/** Rate limit based on user messages sent in the last 10 minutes (database-backed, survives restarts). */
export async function chatRateLimited(userId: string): Promise<boolean> {
  const since = new Date(Date.now() - CHAT_RATE_WINDOW_MS);
  const count = await prisma.chatMessage.count({
    where: { role: "user", createdAt: { gte: since }, conversation: { userId } },
  });
  return count >= CHAT_RATE_LIMIT;
}
