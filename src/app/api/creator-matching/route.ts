import {
  normalizeMatchingResult,
  validateMatchingRequest,
} from "@/infrastructure/creator-matching";

export const maxDuration = 130;
const json = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });

export async function POST(request: Request) {
  const base = process.env.CREATOR_MATCHING_API_BASE_URL;
  const token = process.env.CREATOR_MATCHING_API_TOKEN;
  if (!base || !token)
    return json(
      { code: "not_configured", error: "Creator matching is not set up yet." },
      503,
    );
  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return json(
      { code: "invalid_request", error: "Invalid matching request." },
      400,
    );
  }
  const body = validateMatchingRequest(input);
  if (!body)
    return json(
      {
        code: "invalid_request",
        error:
          "Check the campaign brief, product and brand information before finding creators.",
      },
      400,
    );

  try {
    const response = await fetch(`${base.replace(/\/$/, "")}/discover-leads`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(120_000)]),
    });
    // Upstream errors/debug may contain service internals. Only curated messages reach the browser.
    if (!response.ok) {
      const errors: Record<number, string> = {
        400: "The matching service could not use this campaign. Review the brief and product information.",
        401: "Creator matching credentials need to be checked.",
        403: "Creator matching is not enabled for this account.",
        404: "The matching service endpoint was not found. Please check the service URL with the provider.",
        402: "The matching service has no discovery credits available.",
        422: "The matching service requires different campaign information. Please check the integration settings.",
        429: "Creator matching has reached its request limit. Please try again later.",
      };
      return json(
        {
          code: `upstream_${response.status}`,
          error:
            errors[response.status] ||
            "Creator matching is temporarily unavailable. Please try again.",
        },
        response.status === 429 ? 429 : 502,
      );
    }
    const data: unknown = await response.json();
    // This service also returns HTTP 200 with an error/traceback body.
    if (data && typeof data === "object" && "error" in data) {
      return json(
        {
          code: "upstream_error",
          error:
            "The matching service could not complete this request. Please try again.",
        },
        502,
      );
    }
    const result = normalizeMatchingResult(data);
    if (!result)
      return json(
        {
          code: "invalid_response",
          error:
            "Creator matching returned an unexpected response. Please check the integration.",
        },
        502,
      );
    return json({ ...result, creators: result.creators.slice(0, body.top_n) });
  } catch (error) {
    const timedOut =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    return json(
      {
        code: timedOut ? "timeout" : "unavailable",
        error: timedOut
          ? "Creator matching took too long. Please try again."
          : "Creator matching could not be reached. Please try again.",
      },
      timedOut ? 504 : 502,
    );
  }
}
