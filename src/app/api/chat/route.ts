import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  CHAT_DEMO_REPLY, CHAT_MAX_TEXT, CHAT_RATE_LIMIT, chatMessageView, chatRateLimited, getOrCreateConversation,
} from "@/lib/chat";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/chat[?after=ISO] — oturumdaki kullanıcının konuşması (son 100 mesaj veya "after" sonrası). */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  const conv = await prisma.chatConversation.findFirst({ where: { userId: user.id }, orderBy: { updatedAt: "desc" } });
  if (!conv) return NextResponse.json({ conversationId: null, messages: [] });
  const after = new URL(req.url).searchParams.get("after");
  const afterDate = after ? new Date(after) : null;
  const rows = await prisma.chatMessage.findMany({
    where: { conversationId: conv.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const messages = rows.reverse().map(chatMessageView);
  return NextResponse.json({
    conversationId: conv.id,
    messages: afterDate && !Number.isNaN(afterDate.getTime()) ? messages.filter((m) => new Date(m.createdAt) > afterDate) : messages,
  });
}

const postSchema = z.object({
  text: z.string().trim().min(1, "Mesaj boş olamaz").max(CHAT_MAX_TEXT, `Mesaj en fazla ${CHAT_MAX_TEXT} karakter olabilir`),
  page: z.string().trim().max(300).optional(),
});

/** POST /api/chat — JSON {text,page}. Demo: mesaj kaydedilir ve hemen ardından hazır bot yanıtı yazılır. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
  if (!(req.headers.get("content-type") || "").includes("application/json")) {
    return NextResponse.json({ error: "JSON bekleniyor" }, { status: 415 });
  }

  let json: unknown;
  try { json = await req.json(); } catch { return NextResponse.json({ error: "Gövde geçerli JSON değil" }, { status: 400 }); }
  const parsed = postSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Geçersiz veri" }, { status: 400 });
  }

  if (await chatRateLimited(user.id)) {
    return NextResponse.json(
      { error: `Çok sık mesaj gönderdiniz (10 dakikada en fazla ${CHAT_RATE_LIMIT}). Lütfen biraz bekleyin.` },
      { status: 429 },
    );
  }

  const conv = await getOrCreateConversation(user);
  const message = await prisma.chatMessage.create({
    data: {
      conversationId: conv.id,
      role: "user",
      text: parsed.data.text,
      page: parsed.data.page || null,
    },
  });
  // Demo yanıtı: kullanıcı mesajının hemen ardından bot mesajı olarak yazılır.
  const reply = await prisma.chatMessage.create({
    data: { conversationId: conv.id, role: "bot", text: CHAT_DEMO_REPLY },
  });
  await prisma.chatConversation.update({ where: { id: conv.id }, data: { updatedAt: new Date() } });

  return NextResponse.json(
    { conversationId: conv.id, message: chatMessageView(message), reply: chatMessageView(reply) },
    { status: 201 },
  );
}
