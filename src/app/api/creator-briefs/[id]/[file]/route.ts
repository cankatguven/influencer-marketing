import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import { creatorBriefs } from "@/data/creator-briefs";

/**
 * The designed brief a creator receives: its PDF, page pictures and moodboard. Like the
 * brand's own briefs, it stays behind the demo login (see src/proxy.ts).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; file: string }> },
) {
  const { id, file } = await params;
  const brief = Object.hasOwn(creatorBriefs, id) ? creatorBriefs[id] : undefined;
  // Only known names reach the file system.
  const known = brief?.pdfPages
    ? [
        "pdf",
        ...Array.from({ length: brief.pdfPages }, (_, page) => String(page + 1)),
        ...brief.ideas.flatMap((idea) => idea.image ?? []),
        ...(brief.productImage ? [brief.productImage] : []),
      ]
    : [];
  if (!known.includes(file)) return Response.json({ error: "Brief not found." }, { status: 404 });
  const pdf = file === "pdf";
  const path = join(process.cwd(), "content/creator-briefs", id, pdf ? "brief.pdf" : `${file}.webp`);
  const { size } = await stat(path);
  // Streamed, because the PDF is larger than a buffered response may be when hosted.
  return new Response(Readable.toWeb(createReadStream(path)) as ReadableStream, {
    headers: {
      "Content-Type": pdf ? "application/pdf" : "image/webp",
      "Content-Length": String(size),
      ...(pdf && { "Content-Disposition": `inline; filename="${id}-creator-brief.pdf"` }),
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
