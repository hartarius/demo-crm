import { prisma } from "./db";
import { randomToken, sha256 } from "./crypto";

/** Yeni anahtar üretir. Düz metin yalnızca bir kez döner; veritabanında SHA-256 özeti saklanır. */
export async function createApiKey(botId: string, label: string, createdById: string | null) {
  const secret = randomToken(32);
  const plain = `demo_${secret}`;
  const key = await prisma.apiKey.create({
    data: { botId, label, prefix: plain.slice(0, 10), keyHash: sha256(plain), createdById },
  });
  return { key, plain };
}
