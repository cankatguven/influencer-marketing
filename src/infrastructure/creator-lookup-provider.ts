/**
 * Server-only client for Creator Lookup endpoints other than search.
 * The API key never leaves the server; callers receive normalized data or a typed error.
 */
const BASE = "https://creatorlookup.com/api/v1/";
export const lookupPlatforms = ["instagram", "tiktok", "youtube"] as const;
export const handlePattern = /^[A-Za-z0-9._-]{1,64}$/;

export type ProviderError = {
  status: number;
  code: string;
  error: string;
  retryAt?: number;
};

export function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value : null;
}

export function number(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function safeUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

/** A page to open, not to embed: many creators' own sites still have no https. */
export function pageUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export async function callProvider(
  endpoint: string,
  body: unknown,
  messages: Record<number, string> = {},
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; error: ProviderError }> {
  const key = process.env.CREATORLOOKUP_API_KEY;
  if (!key)
    return {
      ok: false,
      error: {
        status: 503,
        code: "not_configured",
        error: "Creator data is not set up yet.",
      },
    };
  try {
    const response = await fetch(BASE + endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });
    const data: unknown = await response.json().catch(() => ({}));
    const record =
      data && typeof data === "object" ? (data as Record<string, unknown>) : {};
    if (response.ok) return { ok: true, data: record };
    const code =
      typeof record.status === "string"
        ? record.status
        : response.status === 429
          ? "rate_limited"
          : "unavailable";
    const retrySeconds = Number(
      response.headers.get("Retry-After") ||
        record.retry_after ||
        record.retry_after_seconds ||
        0,
    );
    return {
      ok: false,
      error: {
        status: response.status >= 500 ? 502 : response.status,
        code,
        error:
          messages[response.status] ||
          (response.status === 429
            ? "Creator data is busy. Please try again shortly."
            : response.status === 402
              ? "There are not enough credits for this."
              : "This request could not be completed."),
        retryAt:
          retrySeconds > 0 ? Date.now() + retrySeconds * 1000 : undefined,
      },
    };
  } catch {
    return {
      ok: false,
      error: {
        status: 502,
        code: "unavailable",
        error: "Creator data could not be reached.",
      },
    };
  }
}

export function errorResponse(error: ProviderError) {
  return json(
    { error: error.error, code: error.code, retryAt: error.retryAt },
    error.status,
  );
}

export function record(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** Parses `{ platform, handle }` from a request body. */
export async function creatorRef(request: Request) {
  return parseCreatorRef(await request.json().catch(() => null));
}

export function parseCreatorRef(body: unknown) {
  if (!body || typeof body !== "object") return null;
  const { platform, handle } = body as Record<string, unknown>;
  if (
    !lookupPlatforms.includes(platform as (typeof lookupPlatforms)[number]) ||
    typeof handle !== "string"
  )
    return null;
  const clean = handle.trim().replace(/^@/, "");
  return handlePattern.test(clean)
    ? { platform: platform as (typeof lookupPlatforms)[number], handle: clean }
    : null;
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function uuid(value: unknown) {
  return typeof value === "string" && uuidPattern.test(value) ? value : null;
}
