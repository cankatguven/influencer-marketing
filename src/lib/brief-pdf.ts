import { fileSize } from "@/lib/format";

export const MAX_BRIEF_SIZE = 25 * 1024 * 1024;
/** Creator matching accepts 20,000 characters, including the objective and deliverables. */
const MAX_TEXT = 18_000;

export type BriefPdf = { pages: number; text: string; shortened: boolean };
type Piece = { str: string; x: number; y: number; width: number; height: number };
type Line = { text: string; x: number; y: number; height: number; end: number };

/** Why a file cannot be used as a brief, or an empty string. */
export function briefFileProblem(file: File) {
  if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name))
    return "Choose a PDF file.";
  if (file.size > MAX_BRIEF_SIZE)
    return `This PDF is ${fileSize(file.size)}. Choose one of up to 25 MB.`;
  return "";
}

/** Reads the PDF inside the browser; the file is not sent anywhere. */
export async function readBriefPdf(file: File): Promise<BriefPdf> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();
  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    verbosity: 0,
  });
  try {
    const pdf = await task.promise;
    const pages: Piece[][] = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const content = await (await pdf.getPage(number)).getTextContent();
      pages.push(
        content.items.flatMap((item) =>
          "str" in item && item.str.trim()
            ? [
                {
                  str: item.str,
                  x: item.transform[4],
                  y: item.transform[5],
                  width: item.width,
                  height: item.height,
                },
              ]
            : [],
        ),
      );
    }
    const text = briefText(pages);
    return {
      pages: pdf.numPages,
      text: text.slice(0, MAX_TEXT).trimEnd(),
      shortened: text.length > MAX_TEXT,
    };
  } catch (error) {
    throw new Error(
      error instanceof Error && error.name === "PasswordException"
        ? "This PDF is password protected. Save a copy without the password and try again."
        : "This PDF could not be read. Export it again and retry.",
    );
  } finally {
    await task.destroy();
  }
}

/** Puts positioned text back into lines, paragraphs and headings. Exported for tests. */
export function briefText(pages: Piece[][]) {
  const lines = pages.map(linesOf);
  // Logos, footers and page numbers repeat in the same place and say nothing new.
  const seen = new Map<string, number>();
  const place = (line: Line) => `${line.text.replace(/\s*\d{1,3}$/, "")}@${Math.round(line.y / 4)}`;
  for (const page of lines)
    for (const key of new Set(page.map(place)))
      seen.set(key, (seen.get(key) ?? 0) + 1);
  const repeats = Math.max(3, Math.ceil(pages.length / 2));
  const kept = lines.map((page) => {
    const lowest = Math.min(...page.map((line) => line.y));
    return page.filter(
      (line) =>
        seen.get(place(line))! < repeats &&
        !(/^\d{1,3}$/.test(line.text) && line.y - lowest < 4),
    );
  });
  const body = bodyHeight(kept.flat());
  return kept
    .map((page) => paragraphs(page, body))
    .filter(Boolean)
    .join("\n\n");
}

function linesOf(pieces: Piece[]) {
  const lines: Line[] = [];
  for (const piece of pieces) {
    const line = lines.at(-1);
    const gap = line ? piece.x - line.end : 0;
    if (
      line &&
      Math.abs(piece.y - line.y) < Math.max(line.height, piece.height) * 0.4 &&
      gap > -2
    ) {
      const spaced = /\s$/.test(line.text) || /^\s/.test(piece.str);
      line.text += (gap > 1.5 && !spaced ? " " : "") + piece.str;
      line.end = piece.x + piece.width;
      line.height = Math.max(line.height, piece.height);
    } else
      lines.push({
        text: piece.str,
        x: piece.x,
        y: piece.y,
        height: piece.height,
        end: piece.x + piece.width,
      });
  }
  for (const line of lines) line.text = line.text.replace(/\s+/g, " ").trim();
  return lines;
}

/** The text size most of the characters use. */
function bodyHeight(lines: Line[]) {
  const sizes = new Map<number, number>();
  for (const line of lines) {
    const size = Math.round(line.height);
    sizes.set(size, (sizes.get(size) ?? 0) + line.text.length);
  }
  return [...sizes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
}

function paragraphs(lines: Line[], body: number) {
  const blocks: { text: string; heading: boolean; line: Line }[] = [];
  let previous: Line | undefined;
  for (const line of lines) {
    const block = blocks.at(-1);
    const drop = previous ? previous.y - line.y : 0;
    const below =
      previous && drop > 0 && Math.abs(line.x - previous.x) < 6 ? drop : Infinity;
    const sameSize =
      previous && Math.abs(line.height - previous.height) < line.height * 0.1;
    // "30" set large above "TikTok videos" is one fact.
    const figure =
      previous &&
      /^[\d.,%€$£+–-]+$/.test(previous.text) &&
      below < previous.height * 1.5;
    if (block && ((sameSize && below < line.height * 1.75) || figure)) {
      block.text += ` ${line.text}`;
      if (figure) block.heading = false;
    } else
      blocks.push({ text: line.text, heading: line.height > body * 1.12, line });
    previous = line;
  }
  return blocks
    .map((block, index) => {
      const before = blocks[index - 1];
      if (!before) return block.text;
      // Short rows under each other are a list, such as a creator mix or a timeline.
      const list =
        !block.heading &&
        block.text.length < 60 &&
        before.text.length < 60 &&
        Math.abs(block.line.x - before.line.x) < 6 &&
        Math.abs(block.line.height - before.line.height) < 1;
      return (before.heading || list ? "\n" : "\n\n") + block.text;
    })
    .join("");
}
