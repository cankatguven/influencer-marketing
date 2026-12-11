import { BrandMark } from "@/components/brand/brand-mark";
import {
  ACCESS_COOKIE,
  safeNextPath,
  verifyAccessToken,
} from "@/lib/access-gate";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import "./access.css";

export const metadata: Metadata = {
  title: "Sign in — dubme",
  robots: { index: false, follow: false },
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function AccessPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[]; from?: string | string[] }>;
}) {
  const params = await searchParams;
  const from = safeNextPath(first(params.from));
  if (verifyAccessToken((await cookies()).get(ACCESS_COOKIE)?.value))
    redirect(from);
  const invalid = first(params.error) === "1";

  return (
    <main className="access">
      <section className="access-card">
        <BrandMark href={null} size="lg" />
        <h1>Welcome back.</h1>
        <p className="access-lead">
          This demo workspace is private. Sign in to continue.
        </p>
        <form action="/api/access" className="access-form" method="post">
          <input name="from" type="hidden" value={from} />
          {invalid ? (
            <p className="access-error" role="alert">
              The username or password is incorrect.
            </p>
          ) : null}
          <label>
            Username
            <input
              className="input"
              autoCapitalize="none"
              autoComplete="username"
              autoCorrect="off"
              autoFocus
              name="username"
              required
              spellCheck={false}
            />
          </label>
          <label>
            Password
            <input
              className="input"
              autoComplete="current-password"
              name="password"
              required
              type="password"
            />
          </label>
          <button className="btn btn-primary" type="submit">
            Sign in
          </button>
        </form>
      </section>
    </main>
  );
}
