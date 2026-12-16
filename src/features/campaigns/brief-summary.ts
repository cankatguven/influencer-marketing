export type BriefTarget = { value: string; label: string };
export type BriefSection = { label: string; lines: string[] };
export type BudgetLine = { label: string; share?: string; amount?: number };
export type BriefSummary = {
  /** Sections the brief itself names, in the brand's own words. One entry per line or paragraph. */
  sections: { key: SectionKey; label: string; lines: string[] }[];
  /** Figures the brief sets as campaign targets. Never estimated. */
  targets: BriefTarget[];
  /** What has to be made: in total, or by each creator if the brief says so. */
  deliverables: { each: boolean; items: BriefTarget[] };
  budgetLines: BudgetLine[];
  timeline: { when: string; what: string }[];
  /** Everything else the brief says under a heading, grouped by topic. */
  details: { title: string; sections: BriefSection[] }[];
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
/** The rest of a brief, by topic. The label is shown instead of the brief's own heading. */
const detailGroups: { title: string; parts: [label: string, names: string[]][] }[] = [
  {
    title: "Product",
    parts: [
      ["Promise", ["the promise", "product promise"]],
      ["About the product", ["the product", "size and range", "product facts", "product description"]],
    ],
  },
  {
    title: "Audience and tone",
    parts: [
      ["Consumer insight", ["the consumer truth", "consumer insight", "insight"]],
      ["Market", ["market", "markets"]],
      ["Channels", ["where we meet them", "channels", "platforms"]],
      ["What matters to them", ["what matters"]],
      ["Tone of voice", ["how we speak", "tone of voice", "tone", "tonality", "tonalität"]],
    ],
  },
  {
    title: "Creator criteria",
    parts: [
      ["Who we want", ["who we want", "creator profile", "creator criteria"]],
      ["Selection rules", ["selection guardrails", "selection criteria"]],
      ["Creator mix", ["indicative creator mix", "creator mix"]],
    ],
  },
  {
    title: "Agency scope",
    parts: [
      ["Responsibilities", ["agency responsibilities", "responsibilities", "agency scope", "scope of work"]],
      ["Expected response", ["agency response"]],
    ],
  },
  {
    title: "Approvals and rights",
    parts: [
      ["Approvals and rights", ["approvals and rights", "approvals", "usage rights", "before we sign"]],
      ["Timing", ["timing"]],
      ["Hashtags", ["hashtags"]],
    ],
  },
];
const ideaHeadings = ["creative territory", "creative direction", "creative routes", "creative ideas", "pick your route"];
/** Other headings that briefs use. They end the section before them. */
const otherHeadings = new Set([
  ...detailGroups.flatMap((group) => group.parts.flatMap(([, names]) => names)),
  ...ideaHeadings,
  "deliverables", "indicative deliverables", "each creator delivers", "brand context", "timeline", "budget",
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

const contentNoun = /\b(?:videos?|reels?|stor(?:y|ies)|shorts?|assets?|posts?|carousels?|tiktoks?|lives?|photos?|images?|ugc)\b/i;

function deliverablesIn(lines: string[]): BriefSummary["deliverables"] {
  for (const [index, line] of lines.entries()) {
    const inline = line.match(/^([^:]{4,40}):\s*(\S.*)$/);
    const name = normal(inline ? inline[1] : line);
    if (!/deliver/.test(name) || !(inline || isHeading(line))) continue;
    const items: BriefTarget[] = [];
    for (const raw of inline ? [inline[2]] : lines.slice(index + 1)) {
      if (!raw.trim()) continue;
      if (!inline && isHeading(raw)) break;
      // "1 Instagram Reel + 2 Stories. Submit a script…" names the work before the first full stop.
      const found = tidy(raw)
        .split(/\.\s|\.$/)[0]
        .split(/\s*\+\s*|,\s+(?=\d)|\s+and\s+(?=\d)/)
        .flatMap((part) => {
          const match = part.match(/^(\d{1,4})\s*[x×]?\s+(\p{L}.{2,50})$/u);
          return match && contentNoun.test(match[2]) ? [{ value: match[1], label: metricLabel(match[2]) }] : [];
        });
      if (!found.length) break;
      items.push(...found);
    }
    if (items.length) return { each: /each|per creator/.test(name), items };
  }
  return { each: false, items: [] };
}

const amountPattern = String.raw`\d{1,3}(?:[.,]\d{3})+|\d+`;
const budgetLine = new RegExp(
  String.raw`^(\p{L}[\p{L}\s&,/()-]{1,50}?)\s*:?\s+(?:(\d{1,3}(?:[.,]\d)?\s?%)\s*)?(?:(?:EUR|€)?\s*(${amountPattern})\s*(?:EUR|€)?)?$`,
  "iu",
);

/** The lines that follow a total or a "Budget" heading, such as "Creator fees 60% €9,600". */
function budgetLinesIn(lines: string[]) {
  for (const [index, line] of lines.entries()) {
    if (!/\btotal\b.*\bbudget\b|^(?:budget|budget (?:breakdown|split|allocation|plan))$/i.test(tidy(line).replace(/:$/, ""))) continue;
    const found: BudgetLine[] = [];
    for (const raw of lines.slice(index + 1)) {
      if (!raw.trim()) continue;
      const match = tidy(raw).match(budgetLine);
      if (!match || !(match[2] || match[3])) break;
      if (/^total\b/i.test(match[1])) continue;
      found.push({
        label: metricLabel(match[1]),
        ...(match[2] && { share: match[2].replace(/\s/g, "") }),
        ...(match[3] && { amount: Number(match[3].replace(/[.,]/g, "")) }),
      });
    }
    if (found.length > 1) return found;
  }
  return [];
}

const month = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mär|mai|okt|dez)[a-zä]*\\.?";
const oneDay = `\\d{1,2}(?:st|nd|rd|th|\\.)?(?:\\s+${month})?(?:\\s+\\d{4})?`;
const period = `(?:(?:weeks?|wk|w|kw)\\s*\\d{1,2}(?:\\s*[-–]\\s*(?:w|kw)?\\d{1,2})?|(?:${oneDay}\\s*(?:-|–|to)\\s*)?\\d{1,2}(?:st|nd|rd|th|\\.)?\\s+${month}(?:\\s+\\d{4})?)`;
const onlyPeriod = new RegExp(`^${period}$`, "i");
const periodFirst = new RegExp(`^(${period})\\s*[:–-]?\\s+(\\p{L}.{2,110})$`, "iu");

function timelineIn(lines: string[]) {
  const written = lines.map(tidy).filter(Boolean);
  const found = written.flatMap((line, index) => {
    const match = line.match(periodFirst);
    if (match) return [{ when: match[1], what: match[2] }];
    // "Selection and seeding" with its dates on the next line.
    const before = written[index - 1];
    return onlyPeriod.test(line) && before && before.length < 60 && !isHeading(before) && !onlyPeriod.test(before)
      ? [{ when: line, what: before }]
      : [];
  });
  return found.length > 1 ? found : [];
}

/** The numbered routes of a creative territory, or its text when there are none. */
function ideasIn(lines: string[]): BriefSection[] {
  const start = lines.findIndex((line) => isHeading(line) && ideaHeadings.includes(normal(line)));
  if (start < 0) return [];
  const chapter = isChapter(lines[start]) ? parseInt(lines[start]) : undefined;
  const ideas: BriefSection[] = [];
  for (const line of lines.slice(start + 1)) {
    const numbered = line.match(/^\s*0?(\d{1,2})\s*[/.)]?\s+(\S.*)$/);
    const ends = chapter ? isChapter(line) && parseInt(line) === chapter + 1 : isHeading(line);
    if (ends) break;
    if (numbered && Number(numbered[1]) === ideas.length + 1) {
      const [, title, text] = numbered[2].match(/^([^:]{2,50}):\s*(\S.*)$/) ?? [null, numbered[2], ""];
      ideas.push({ label: title!.trim(), lines: text ? [text] : [] });
    } else if (line.trim()) ideas.at(-1)?.lines.push(line.trim());
  }
  if (ideas.length) return ideas;
  const body = chapter ? [] : bodyAfter(lines, start);
  return body.length ? [{ label: "Direction", lines: body }] : [];
}

function detailsIn(lines: string[]) {
  const find = (names: string[]): string[] => {
    for (const [index, line] of lines.entries()) {
      if (isHeading(line) && !isChapter(line) && names.includes(normal(line))) {
        const body = bodyAfter(lines, index);
        if (body.length) return body;
      }
      const inline = line.match(/^([^:]{2,40}):\s*(\S.*)$/);
      if (inline && names.includes(normal(inline[1]))) return [inline[2].trim()];
      // A PDF can join a small heading and its sentence: "The consumer truth I want…".
      const joined = names.find((name) => name.split(" ").length > 2 && line.trim().toLowerCase().startsWith(`${name} `));
      const rest = joined && line.trim().slice(joined.length + 1);
      if (rest && /^["“]?\p{Lu}/u.test(rest)) return [rest];
    }
    return [];
  };
  const groups = detailGroups.map(({ title, parts }) => ({
    title,
    sections: parts.flatMap(([label, names]) => {
      const body = find(names);
      return body.length ? [{ label, lines: body }] : [];
    }),
  }));
  const mix = groups.flatMap((group) => group.sections).find((section) => section.label === "Creator mix");
  const total = lines.find((line) => /^\d+ creators?\b/i.test(line.trim()));
  if (mix && total && !mix.lines.includes(total.trim())) mix.lines.push(total.trim());
  const claims = lines.find((line) => /\bclaims?\b.*\bapproved\b/i.test(line) && line.length < 240);
  const approvals = groups.find((group) => group.title === "Approvals and rights")!;
  if (claims) approvals.sections.push({ label: "Product claims", lines: [claims.trim()] });

  // Headings we do not know by name still belong to what is being approved.
  const known = new Set([...otherHeadings, ...sections.flatMap((section) => section.names)]);
  const cover = lines.findIndex(isChapter);
  const other = lines.flatMap((line, index) => {
    const name = normal(line);
    if (index < cover || !isHeading(line) || isChapter(line) || (known.has(name) && name !== "brand context")) return [];
    const body = bodyAfter(lines, index);
    return body.some((item) => item.length > 30) ? [{ label: name.charAt(0).toUpperCase() + name.slice(1), lines: body }] : [];
  });
  return [{ title: "Creative ideas", sections: ideasIn(lines) }, ...groups, { title: "Other notes", sections: other }].filter(
    (group) => group.sections.length,
  );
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
    deliverables: deliverablesIn(lines),
    budgetLines: budgetLinesIn(lines),
    timeline: timelineIn(lines),
    details: detailsIn(lines),
    missing,
    budget: budgetIn(text),
    ...(!found.length && plain && { excerpt: plain.length > 420 ? `${plain.slice(0, 420).replace(/\s\S*$/, "")}…` : plain }),
  };
}

/** Long lists are cut for the overview; the rest stays one click away in the full brief. */
export const visibleLines = (lines: string[]) => ({ shown: lines.slice(0, maxLines), more: Math.max(0, lines.length - maxLines) });
