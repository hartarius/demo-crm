import { prisma } from "./db";
import { randomToken, sha256 } from "./crypto";

/** Creates a new API key. The plaintext is returned only once; the database stores its SHA-256 digest. */
export async function createApiKey(botId: string, label: string, createdById: string | null) {
  const secret = randomToken(32);
  const plain = `demo_${secret}`;
  const key = await prisma.apiKey.create({
    data: { botId, label, prefix: plain.slice(0, 10), keyHash: sha256(plain), createdById },
  });
  return { key, plain };
}
