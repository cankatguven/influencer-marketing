import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  accessCookieOptions,
  createAccessToken,
  credentialsMatch,
  safeNextPath,
} from "@/lib/access-gate";

/** Relative Location: the browser stays on the host it used, so the cookie is sent back. */
function redirectTo(path: string) {
  return new NextResponse(null, {
    status: 303,
    headers: { Location: path, "Cache-Control": "no-store" },
  });
}

export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const username = String(form?.get("username") ?? "");
  const password = String(form?.get("password") ?? "");
  const from = safeNextPath(String(form?.get("from") ?? ""));

  if (!credentialsMatch(username, password)) {
    const search = new URLSearchParams({ error: "1", from });
    return redirectTo(`/access?${search.toString()}`);
  }

  const response = redirectTo(from);
  response.cookies.set(ACCESS_COOKIE, createAccessToken(), accessCookieOptions());
  return response;
}
