import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  CHAT_DEMO_REPLY, CHAT_MAX_TEXT, CHAT_RATE_LIMIT, chatMessageView, chatRateLimited, getOrCreateConversation,
} from "@/lib/chat";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** GET /api/chat[?after=ISO] — the session user's conversation (last 100 messages, or everything after "after"). */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign-in required" }, { status: 401 });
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
  text: z.string().trim().min(1, "Message cannot be empty").max(CHAT_MAX_TEXT, `Message can be at most ${CHAT_MAX_TEXT} characters`),
  page: z.string().trim().max(300).optional(),
});

/** POST /api/chat — JSON {text,page}. Demo: the message is saved and a canned bot reply is written right after it. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign-in required" }, { status: 401 });
  if (!(req.headers.get("content-type") || "").includes("application/json")) {
    return NextResponse.json({ error: "JSON expected" }, { status: 415 });
  }

  let json: unknown;
  try { json = await req.json(); } catch { return NextResponse.json({ error: "Body is not valid JSON" }, { status: 400 }); }
  const parsed = postSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid data" }, { status: 400 });
  }

  if (await chatRateLimited(user.id)) {
    return NextResponse.json(
      { error: `You are sending messages too often (at most ${CHAT_RATE_LIMIT} per 10 minutes). Please wait a moment.` },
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
  // Demo reply: written as a bot message right after the user's message.
  const reply = await prisma.chatMessage.create({
    data: { conversationId: conv.id, role: "bot", text: CHAT_DEMO_REPLY },
  });
  await prisma.chatConversation.update({ where: { id: conv.id }, data: { updatedAt: new Date() } });

  return NextResponse.json(
    { conversationId: conv.id, message: chatMessageView(message), reply: chatMessageView(reply) },
    { status: 201 },
  );
}
