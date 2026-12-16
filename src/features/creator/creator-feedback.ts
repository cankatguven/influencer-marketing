import type { Campaign, Participation } from "@/domain/types";
import { reviewScript } from "@/domain/workflow";
import type { AssistantAnswer } from "./assistant-answers";
import type { creatorBriefFor } from "./creator-brief";

/** What the browser can read from an attached file. Nothing in the picture itself is judged. */
export type ContentFile = { kind: "video" | "image"; width: number; height: number; seconds?: number };
type Brief = ReturnType<typeof creatorBriefFor>;
type Point = NonNullable<AssistantAnswer["points"]>[number];

const DISCLOSURE = /#ad\b|paid partnership|anzeige|werbung/i;
/** A calm speaking pace for short videos. */
const WORDS_PER_SECOND = 2.5;
const words = (text: string) => text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

/** The words said on camera: no scene labels, stage directions, hashtags or ad label. */
export function spokenLines(script: string) {
  return script
    .split("\n")
    .filter((line) => !/^\W*(#ad\b|paid partnership|anzeige|werbung)/i.test(line.trim()))
    .map((line) => line.replace(/\[[^\]]*\]|\([^)]*\)|#[\p{L}\p{N}_]+/gu, "").trim())
    .filter((line) => words(line) > 0);
}

/** "15–45 seconds" from the brief, or "30 seconds each" from the agreed content. */
function askedLength(c: Campaign, brief: Brief) {
  const text = [...(brief.deliverables ?? []).map(([, value]) => value), c.deliverable].find((value) => /\d\s*(s\b|sec)/i.test(value));
  const found = text?.match(/(\d+)(?:\s*[–-]\s*(\d+))?\s*s/i);
  if (!found) return null;
  const from = Number(found[1]);
  return found[2] ? { from, to: Number(found[2]), label: `${from}–${found[2]} seconds` } : { from: from - 5, to: from + 5, label: `${from} seconds` };
}

/** A verdict that always agrees with the points below it. */
function verdict(points: Point[], subject: string, ready: string) {
  const open = points.filter((point) => point.tone === "fix").length;
  return open === 0 ? ready : `${open === points.length ? "" : "Good base. "}${open === 1 ? "One thing" : `${open} things`} to improve in your ${subject}.`;
}
const sorted = (points: Point[]) => [...points].sort((a, b) => Number(b.tone === "fix") - Number(a.tone === "fix"));

export function scriptFeedback(
  { c, brand, script, strict, editable }: { c: Campaign; brand: string; script: string; strict?: boolean; editable: boolean },
  brief: Brief,
  openings: string[],
  musts: string[],
): AssistantAnswer {
  const lines = spokenLines(script);
  if (words(lines.join(" ")) < 8)
    return {
      text: "Write a first version and I’ll read it with you. One of these can get you started.",
      lines: { items: openings, action: "use" },
    };
  const passed = (label: string) => reviewScript(script, c, strict).find((check) => check.label.startsWith(label))?.pass ?? true;
  const points: Point[] = [];
  const add = (good: boolean, title: string, praise: string, advice: string) =>
    points.push({ tone: good ? "good" : "fix", title, text: good ? praise : advice });

  const opening = lines[0].match(/^.*?[.!?…](?=\s|$)/)?.[0] ?? lines[0];
  const quoted = opening.length > 90 ? `${opening.slice(0, 87).trimEnd()}…` : opening;
  const shortOpening = words(opening) <= 14;
  add(
    shortOpening,
    "Opening",
    `“${quoted}” is short enough to land in the first three seconds.`,
    `“${quoted}” takes about ${Math.round(words(opening) / WORDS_PER_SECOND)} seconds to say. Get to the point in three.`,
  );

  const hasLabel = DISCLOSURE.test(script);
  const labelFirst = DISCLOSURE.test(script.trim().split("\n")[0] ?? "");
  add(
    hasLabel && labelFirst,
    "Ad label",
    "The paid partnership is clear from the first line.",
    hasLabel ? "Your label comes later in the script. Move it to the very start." : `Start with “#ad · Paid partnership with ${brand}”.`,
  );

  const name = c.product.toLowerCase();
  const at = lines.findIndex((line) => line.toLowerCase().includes(name));
  add(
    passed("Product name") && at >= 0 && at <= Math.max(1, Math.floor(lines.length / 2)),
    "Product",
    `You name ${c.product} early, so people know what they’re looking at.`,
    at >= 0 ? `${c.product} comes up late. Say the name in the first half.` : `Say the full name once: ${c.product}.`,
  );

  add(
    passed("Product claims") && passed("Personal-experience"),
    "Your voice",
    "It reads like your own experience, without big promises.",
    passed("Product claims")
      ? "Say what you notice yourself, such as “it feels light on me”, instead of an absolute claim."
      : "One line promises too much. Say what you notice yourself instead.",
  );

  const seconds = Math.round(words(lines.join(" ")) / WORDS_PER_SECOND);
  const asked = askedLength(c, brief);
  // Speaking faster or slower changes little; only a script that cannot fit is a problem.
  if (asked)
    add(
      seconds <= asked.to,
      "Length",
      `About ${seconds} seconds when spoken. The brief asks for ${asked.label}${seconds < asked.from ? ", so there is room for close-ups" : ""}.`,
      `About ${seconds} seconds when spoken, and the brief asks for ${asked.label}. Cut the line you would miss least.`,
    );

  add(
    passed("Clear call"),
    "Ending",
    "Your last scene tells people what to do next.",
    `Close with one clear step, such as “Discover ${c.product} at ${brand}”.`,
  );

  const shots = musts.filter((item) => !DISCLOSURE.test(item) && !/disclos|label|\btag\b/i.test(item)).slice(0, 3);
  const text = verdict(points, "script", editable ? "This is ready to send. It follows the brief and still sounds like you." : "A strong script. It follows the brief and still sounds like you.");
  const idea: Point[] = shots.length
    ? [{ tone: "idea", title: "When you film", text: `The brief wants to see this: ${shots.map((item) => item.replace(/\.$/, "").replace(/^[A-Z](?=[a-z])/, (letter) => letter.toLowerCase())).join("; ")}.` }]
    : [];
  return {
    text,
    points: [...sorted(points), ...idea],
    ...(!shortOpening && editable && { lines: { items: openings.slice(0, 2), action: "use" as const } }),
    note: editable
      ? "Read it out loud once. Where you stumble, use your own words."
      : `${brand} has this version now. If they leave a note, you can work these points in.`,
  };
}

export function contentFeedback(
  { c, p, brand }: { c: Campaign; p: Participation; brand: string },
  brief: Brief,
  file: ContentFile | null,
  musts: string[],
): AssistantAnswer {
  if (!p.fileName)
    return {
      text: "Attach your video or photo above and I’ll check its format and length against the brief. Until then, this is what it needs to show.",
      list: { tone: "look", items: musts },
    };
  const points: Point[] = [];
  if (file) {
    const vertical = file.height > file.width;
    const ratio = file.width / file.height;
    const full = Math.abs(ratio - 9 / 16) < 0.03;
    const size = `${file.width} × ${file.height}`;
    // A feed photo may be square or 4:5; only video has to fill the screen.
    const fits = file.kind === "video" ? full : ratio <= 1.01;
    points.push({
      tone: fits ? "good" : "fix",
      title: "Format",
      text: fits
        ? `${full ? "Vertical, 9:16" : vertical ? "Upright" : "Square"} (${size}). That works on a phone.`
        : `${vertical ? "Upright, but not 9:16" : "Landscape"} (${size}). Export it as 9:16 so it fills the screen.`,
    });
    const sharp = Math.min(file.width, file.height) >= 720;
    points.push({
      tone: sharp ? "good" : "fix",
      title: "Sharpness",
      text: sharp ? "The resolution is high enough for a clear product close-up." : "The resolution is low. Export it in 1080 pixels if you can.",
    });
    const asked = askedLength(c, brief);
    if (file.kind === "video" && file.seconds && asked) {
      const seconds = Math.round(file.seconds);
      const ok = seconds >= asked.from && seconds <= asked.to;
      points.push({
        tone: ok ? "good" : "fix",
        title: "Length",
        text: ok
          ? `${seconds} seconds. The brief asks for ${asked.label}.`
          : `${seconds} seconds, and the brief asks for ${asked.label}. ${seconds > asked.to ? "Trim the slowest part." : "Add a close-up or your own take."}`,
      });
    }
  }
  const waiting = p.stage === "content_review";
  return {
    text: file
      ? `${verdict(points, "file", "Your file fits.")} Now watch it once as ${brand} would, and look for these.`
      : `Watch it once as ${brand} would, and look for these.`,
    ...(points.length && { points: sorted(points) }),
    list: { tone: "look", items: musts },
    note: waiting
      ? `${brand} has this version now. Any notes will appear right here.`
      : "I check the file and the brief. How it feels is your call, and the final look is the brand’s.",
  };
}
