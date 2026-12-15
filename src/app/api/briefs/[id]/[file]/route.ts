import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { seededBriefs } from "@/lib/campaign-briefs";

/**
 * Sample campaign briefs. They hold budgets and targets, so they live outside `public`
 * and these extensionless addresses stay behind the demo login (see src/proxy.ts).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; file: string }> },
) {
  const { id, file } = await params;
  // Only known names reach the file system.
  const pages = Object.hasOwn(seededBriefs, id) ? seededBriefs[id] : 0;
  const pdf = file === "pdf";
  const page = Number(file);
  if (!pages || !(pdf || (String(page) === file && Number.isInteger(page) && page >= 1 && page <= pages)))
    return Response.json({ error: "Brief not found." }, { status: 404 });
  const body = await readFile(
    join(process.cwd(), "content/briefs", id, pdf ? "brief.pdf" : `${page}.webp`),
  );
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": pdf ? "application/pdf" : "image/webp",
      ...(pdf && { "Content-Disposition": `inline; filename="${id}-brief.pdf"` }),
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
