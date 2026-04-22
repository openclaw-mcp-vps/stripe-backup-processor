import { createHmac, timingSafeEqual } from "node:crypto";

export const ACCESS_COOKIE_NAME = "sbp_access";
const ACCESS_COOKIE_TTL_SECONDS = 60 * 60 * 24 * 30;

function getCookieSecret() {
  return process.env.STRIPE_WEBHOOK_SECRET ?? "sbp-dev-secret-change-me";
}

function toBase64Url(input: string) {
  return Buffer.from(input, "utf8").toString("base64url");
}

function fromBase64Url(input: string) {
  return Buffer.from(input, "base64url").toString("utf8");
}

function sign(payload: string) {
  return createHmac("sha256", getCookieSecret()).update(payload).digest("base64url");
}

export function createAccessToken(email: string) {
  const payload = JSON.stringify({
    email,
    issuedAt: Date.now(),
    expiresAt: Date.now() + ACCESS_COOKIE_TTL_SECONDS * 1000
  });

  const encoded = toBase64Url(payload);
  const signature = sign(encoded);

  return `${encoded}.${signature}`;
}

export function verifyAccessToken(token: string | undefined) {
  if (!token) {
    return null;
  }

  const [encoded, signature] = token.split(".");

  if (!encoded || !signature) {
    return null;
  }

  const expected = sign(encoded);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (signatureBuffer.length !== expectedBuffer.length) {
    return null;
  }

  const valid = timingSafeEqual(signatureBuffer, expectedBuffer);

  if (!valid) {
    return null;
  }

  try {
    const payload = JSON.parse(fromBase64Url(encoded)) as {
      email: string;
      issuedAt: number;
      expiresAt: number;
    };

    if (!payload.email || payload.expiresAt < Date.now()) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export const accessCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: ACCESS_COOKIE_TTL_SECONDS
};
