import { prisma } from "./db";

/**
 * Sohbet baloncuğu (Satış Asistanı) ortak mantığı — demo sürümü.
 * Dış bot/webhook/e-posta entegrasyonu yoktur: kullanıcı bir mesaj gönderdiğinde
 * hazır demo yanıtı hemen veritabanına bot mesajı olarak yazılır (bkz. api/chat/route.ts).
 */
export const CHAT_MAX_TEXT = 2000;
export const CHAT_RATE_LIMIT = 20; // mesaj
export const CHAT_RATE_WINDOW_MS = 10 * 60_000; // 10 dakika
export const CHAT_BOT_SLUG = "crm-botu";

/** Kullanıcı mesajının ardından hemen yazılan hazır bot yanıtı */
export const CHAT_DEMO_REPLY =
  "Bu herkese açık bir demodur; gerçek CRM'de bu mesaj Satış Asistanı botuna iletilir ve bot buradan yanıt verir.";

export type ChatUser = { id: string; name: string; email: string };

export function chatMessageView(m: {
  id: string; role: string; text: string; page: string | null; createdAt: Date;
}) {
  return {
    id: m.id, role: m.role, text: m.text, page: m.page, createdAt: m.createdAt.toISOString(),
  };
}

/** Kullanıcının en son konuşmasını döner, yoksa oluşturur. */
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

/** Son 10 dakikada gönderilen kullanıcı mesajı sayısına göre sınır (veritabanı tabanlı, yeniden başlatmada sıfırlanmaz). */
export async function chatRateLimited(userId: string): Promise<boolean> {
  const since = new Date(Date.now() - CHAT_RATE_WINDOW_MS);
  const count = await prisma.chatMessage.count({
    where: { role: "user", createdAt: { gte: since }, conversation: { userId } },
  });
  return count >= CHAT_RATE_LIMIT;
}
