import crypto from "crypto";

const TOKEN_TTL_MS = 10 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;

type RateLimitEntry = {
  count: number;
  resetAt: number;
};

const rateLimitStore = new Map<string, RateLimitEntry>();

function getSecret() {
  return process.env.OTP_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

function base64UrlEncode(value: string) {
  return Buffer.from(value).toString("base64url");
}

function base64UrlDecode(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

function sign(value: string) {
  return crypto.createHmac("sha256", getSecret()).update(value).digest("base64url");
}

export function hashOtp(value: string, salt = getSecret()) {
  return crypto.createHmac("sha256", salt).update(value).digest("hex");
}

export function createOtpVerificationToken(
  email: string,
  purpose: "signup" | "password_reset"
) {
  const payload = JSON.stringify({
    email: email.toLowerCase().trim(),
    purpose,
    expiresAt: Date.now() + TOKEN_TTL_MS,
    nonce: crypto.randomUUID(),
  });
  const encodedPayload = base64UrlEncode(payload);

  return `${encodedPayload}.${sign(encodedPayload)}`;
}

export function verifyOtpVerificationToken(
  token: unknown,
  email: string,
  purpose: "signup" | "password_reset"
) {
  if (typeof token !== "string") return false;

  const [encodedPayload, signature] = token.split(".");
  if (!encodedPayload || !signature) return false;

  const expectedSignature = sign(encodedPayload);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return false;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload)) as {
      email?: string;
      purpose?: string;
      expiresAt?: number;
    };

    return (
      payload.email === email.toLowerCase().trim() &&
      payload.purpose === purpose &&
      typeof payload.expiresAt === "number" &&
      payload.expiresAt > Date.now()
    );
  } catch {
    return false;
  }
}

export function isRateLimited(key: string, limit: number) {
  const now = Date.now();
  const entry = rateLimitStore.get(key);

  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  entry.count += 1;
  return entry.count > limit;
}
