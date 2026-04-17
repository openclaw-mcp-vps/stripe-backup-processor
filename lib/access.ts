import crypto from "node:crypto";

interface AccessPayload {
  email: string;
  expiresAt: number;
}

function getSecret() {
  return process.env.LEMON_SQUEEZY_WEBHOOK_SECRET || "dev-insecure-secret";
}

export function createAccessToken(email: string, ttlDays = 30) {
  const payload: AccessPayload = {
    email,
    expiresAt: Date.now() + ttlDays * 24 * 60 * 60 * 1000
  };

  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  return `${encoded}.${signature}`;
}

export function verifyAccessToken(token: string): AccessPayload | null {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) {
    return null;
  }

  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(encoded)
    .digest("base64url");

  if (signature !== expected) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as AccessPayload;

    if (payload.expiresAt < Date.now()) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}
