import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** Temporary shared login for the private demo. Server-only: never import from client code. */
const USERNAME = "agency";
const PASSWORD = "adminDemo*$";

export const ACCESS_COOKIE = "dubme_access";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function accessCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  };
}

function digestEqual(left: string, right: string) {
  const a = createHash("sha256").update(left).digest();
  const b = createHash("sha256").update(right).digest();
  return timingSafeEqual(a, b);
}

export function credentialsMatch(username: string, password: string) {
  const userOk = digestEqual(username.trim(), USERNAME);
  const passOk = digestEqual(password, PASSWORD);
  return userOk && passOk;
}

/** Keyed by the password, so changing it signs everyone out. */
function sign(payload: string) {
  return createHmac("sha256", PASSWORD).update(payload).digest();
}

export function createAccessToken(now = Date.now()) {
  const payload = String(Math.floor(now / 1000) + MAX_AGE_SECONDS);
  return `${payload}.${sign(payload).toString("base64url")}`;
}

export function verifyAccessToken(token: string | undefined, now = Date.now()) {
  if (!token) return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const payload = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!/^\d{1,12}$/.test(payload) || !signature) return false;
  const expires = Number(payload);
  const seconds = Math.floor(now / 1000);
  if (expires < seconds || expires > seconds + MAX_AGE_SECONDS + 60)
    return false;
  const expected = sign(payload);
  const actual = Buffer.from(signature, "base64url");
  return (
    actual.length === expected.length && timingSafeEqual(actual, expected)
  );
}

/** Only same-site app paths may be used after login; anything else opens the overview. */
export function safeNextPath(value: string | undefined | null) {
  const fallback = "/";
  if (!value || value.length > 2048) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return fallback;
  }
  if (
    !decoded.startsWith("/") ||
    decoded.startsWith("//") ||
    decoded.includes("\\") ||
    decoded.includes("://") ||
    decoded.includes("\0")
  )
    return fallback;
  const hashless = decoded.split("#")[0] || fallback;
  const pathname = hashless.split("?")[0] || fallback;
  if (
    pathname === "/access" ||
    pathname.startsWith("/access/") ||
    pathname.startsWith("/api/") ||
    pathname.includes("..")
  )
    return fallback;
  return hashless;
}
