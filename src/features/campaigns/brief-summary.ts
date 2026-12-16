export type BriefTarget = { value: string; label: string };
export type BriefSummary = {
  /** Sections the brief itself names, in the brand's own words. One entry per line or paragraph. */
  sections: { key: SectionKey; label: string; lines: string[] }[];
  /** Figures the brief sets as campaign targets. Never estimated. */
  targets: BriefTarget[];
  /** Essentials that could not be found under a heading of their own. */
  missing: string[];
  /** The total budget the text mentions, to compare with the campaign budget. */
  budget?: number;
  /** The start of the text, for a brief without recognisable headings. */
  excerpt?: string;
};
type SectionKey = "goal" | "success" | "audience" | "message" | "musts" | "avoid";

const sections: { key: SectionKey; label: string; names: string[]; essential?: string }[] = [
  {
    key: "goal",
    label: "Goal",
    essential: "a goal",
    names: ["our ambition", "the idea", "goal", "goals", "our goal", "campaign goal", "campaign goals", "objective", "objectives", "campaign objective", "campaign objectives", "ziel", "ziele", "kampagnenziel"],
  },
  {
    key: "success",
    label: "What success looks like",
    names: ["what success looks like", "success looks like", "success", "success criteria", "erfolgskriterien"],
  },
  {
    key: "audience",
    label: "Audience",
    essential: "a target audience",
    names: ["who it is for", "who its for", "target audience", "target group", "audience", "zielgruppe"],
  },
  {
    key: "message",
    label: "Key message",
    essential: "a key message",
    names: ["the message", "key message", "key messages", "main message", "core message", "message", "kernbotschaft", "botschaft"],
  },
  {
    key: "musts",
    label: "Must-haves",
    essential: "must-haves",
    names: ["must haves", "must have", "non negotiables", "mandatories", "mandatory", "requirements", "dos", "pflichtangaben"],
  },
  {
    key: "avoid",
    label: "Please avoid",
    names: ["please avoid", "avoid", "donts", "do not", "what to avoid", "bitte vermeiden"],
  },
];
/** Other headings that briefs use. They end the section before them. */
const otherHeadings = new Set([
  "the consumer truth", "where we meet them", "what matters", "how we speak", "tone of voice", "the product", "the promise", "product facts",
  "creative direction", "pick your route", "who we want", "selection guardrails", "indicative creator mix", "deliverables", "indicative deliverables",
  "each creator delivers", "approvals and rights", "before we sign", "brand context", "timeline", "timing", "budget", "market", "hashtags",
  "proposed planning targets", "planning targets", "targets", "kpis", "kpi",
]);
/** Figures here describe creators, the product or past results, not this campaign's targets. */
const notTargets = /creator|selection|guardrail|who we want|product|evidence|context|knowledge|consumer truth|learnings|past|previous|benchmark/;

const maxLines = 8;
const normal = (line: string) =>
  line
    .replace(/^\s*(?:\d{1,2}\s*[/.)]\s*|#+\s*|[-•*]\s+)/, "")
    .replace(/[*_]+/g, "")
    .replace(/[’']/g, "")
    .replace(/[-–]/g, " ")
    .replace(/[:\s]+$/, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
const sectionOf = (name: string) => sections.find((section) => section.names.includes(name));
const isChapter = (line: string) => /^\s*\d{1,2}\s*\/\s*\S/.test(line);
const isHeading = (line: string) => {
  const text = line.trim();
  return (
    !!text &&
    text.length < 60 &&
    (isChapter(text) ||
      !!sectionOf(normal(text)) ||
      otherHeadings.has(normal(text)) ||
      /^#{1,4}\s/.test(text) ||
      // "PRODUCT FACTS", but not "18-27 PRIMARY / GEN Z" or "#AD".
      (/^\p{Lu}/u.test(text) && text === text.toUpperCase() && /\p{L}{2,}.*\p{L}{2,}/u.test(text) && !/[.!?]$/.test(text)))
  );
};
const tidy = (line: string) => line.replace(/^\s*(?:[-•*–]|\d{1,2}[.)])\s+/, "").trim();

function bodyAfter(lines: string[], start: number) {
  const chapter = isChapter(lines[start]);
  const body: string[] = [];
  let headline = false;
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) {
      if (!body.length) continue;
      // Lists are sometimes written with an empty line between the points.
      const next = lines.slice(i + 1).findIndex((item) => item.trim());
      if (next < 0) break;
      const at = i + 1 + next;
      const bullet = /^\s*(?:[-•*–]|\d{1,2}[.)])\s+/;
      const alone = !lines[at + 1]?.trim();
      if (!(bullet.test(lines[at]) && bullet.test(lines[i - 1])) && !(chapter && alone && !isHeading(lines[at]))) break;
      i = at - 1;
      continue;
    }
    if (isHeading(line)) break;
    // A chapter such as "03 / AUDIENCE" opens with a headline before its facts.
    if (chapter && !headline && !body.length && lines[i + 1]?.trim()) {
      headline = true;
      continue;
    }
    body.push(tidy(line));
  }
  return body;
}

const metrics = [
  /^(?:total |paid |organic )?(?:impressions|impressionen)$/,
  /^(?:unique |total |net )?(?:reach|reichweite|people reached)$/,
  /^(?:average |avg )?(?:engagement(?: rate)?|er)$/,
  /^(?:engagements|interactions|interaktionen)$/,
  /^(?:video |total )?(?:views|aufrufe)$/,
  /^(?:view through rate|vtr|completion rate)$/,
  /^(?:link |website )?(?:clicks|klicks)$/,
  /^(?:click through rate|ctr)$/,
  /^(?:blended |average |target |max )?(?:cpm|cpc|cpv|cpe|cpa|roas)$/,
  /^(?:positive )?sentiment$/,
  /^(?:saves|shares|comments|conversions|sales|orders|sign ups|signups|new followers|follower growth|promo code uses)$/,
];
const figure = String.raw`(?:(?:at least|min\.?|minimum|up to|max\.?|about|around|ca\.?|over|more than|[>≥≤<~+])\s*)?(?:(?:EUR|GBP|USD|€|£|\$)\s*)?\d[\d.,]*\s*(?:(?:k|m|mio|million|thousand|bn)\b\.?)?\s*(?:%|x\b|€|EUR\b)?\s*\+?`;
const onlyFigure = new RegExp(`^${figure}$`, "i");
const figureFirst = new RegExp(`^(${figure})\\s*(?:in |of )?(\\p{L}[\\p{L}\\s-]*)$`, "iu");
const figureLast = new RegExp(`^(\\p{L}[\\p{L}\\s-]*?)\\s*(?::|=|–|-|\\bof\\b)?\\s*(${figure})$`, "iu");
const isMetric = (label: string) => metrics.some((pattern) => pattern.test(normal(label)));
const metricLabel = (label: string) => {
  const text = label.replace(/\s+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

function targetsIn(lines: string[]) {
  const found = new Map<string, BriefTarget>();
  const add = (value: string, label: string) => {
    const key = normal(label);
    if (!found.has(key)) found.set(key, { value: value.replace(/\s+/g, " ").trim(), label: metricLabel(label) });
  };
  let heading = "";
  let chapter = "";
  lines.forEach((raw, index) => {
    const line = tidy(raw);
    if (!line) return;
    if (onlyFigure.test(line)) {
      // A large figure with its label on the next line.
      const label = lines[index + 1]?.trim() ?? "";
      if (!notTargets.test(heading + chapter) && isMetric(label)) add(line, label);
      return;
    }
    const parts = line
      .replace(/^(?:[\p{L}\s-]*\b)?(?:targets?|kpis?|goals?|ziele?)\s*:\s*/iu, "")
      .split(/,(?!\d)|;|•|·|\||\s&\s|\sand\s|\sund\s/)
      .map((part) => part.trim().replace(/[.!]$/, ""));
    const before = found.size;
    if (!notTargets.test(heading + chapter))
      for (const part of parts) {
        const first = part.match(figureFirst);
        const last = part.match(figureLast);
        if (first && isMetric(first[2])) add(first[1], first[2]);
        else if (last && isMetric(last[1])) add(last[2], last[1]);
      }
    if (found.size === before && isHeading(raw)) {
      heading = normal(raw);
      if (isChapter(raw)) chapter = ` ${heading}`;
    }
  });
  return [...found.values()];
}

function budgetIn(text: string) {
  const amount = String.raw`(?:EUR|€)\s*(\d{1,3}(?:[.,]\d{3})+|\d+)(?![\d.,]*\d|\s*(?:k|m)\b)`;
  const match =
    text.match(new RegExp(String.raw`\b(?:proposed|total|campaign|overall|indicative)\s+budget\s*:?\s*${amount}`, "i")) ??
    text.match(new RegExp(String.raw`${amount}\s+total(?: indicative| campaign)? budget`, "i"));
  return match ? Number(match[1].replace(/[.,]/g, "")) : undefined;
}

/** Picks out what a brand needs to approve a brief. Shows only what the brief says itself. */
export function summarizeBrief(text: string): BriefSummary {
  const lines = text.replace(/\r/g, "").split("\n");
  const found = sections.flatMap(({ key, label, names }) => {
    const candidates = lines.flatMap((line, index) => {
      const inline = line.match(/^([^:]{2,40}):\s*(\S.*)$/);
      if (inline && names.includes(normal(inline[1]))) return [{ rank: 0, lines: [inline[2].trim()] }];
      if (!isHeading(line) || !names.includes(normal(line))) return [];
      return [{ rank: isChapter(line) ? 1 : 0, lines: bodyAfter(lines, index) }];
    });
    const best = candidates.filter((item) => item.lines.length).sort((a, b) => a.rank - b.rank)[0];
    return best ? [{ key, label, lines: best.lines }] : [];
  });
  const missing = sections.flatMap(({ key, essential }) =>
    essential && !found.some((section) => section.key === key) ? [essential] : [],
  );
  const plain = text.replace(/\s+/g, " ").trim();
  return {
    sections: found,
    targets: targetsIn(lines),
    missing,
    budget: budgetIn(text),
    ...(!found.length && plain && { excerpt: plain.length > 420 ? `${plain.slice(0, 420).replace(/\s\S*$/, "")}…` : plain }),
  };
}

/** Long lists are cut for the overview; the rest stays one click away in the full brief. */
export const visibleLines = (lines: string[]) => ({ shown: lines.slice(0, maxLines), more: Math.max(0, lines.length - maxLines) });
