import type { Campaign, Participation, Stage } from "@/domain/types";
import { reviewScript } from "@/domain/workflow";
import { money } from "@/lib/format";
import { briefDay, creatorBriefFor } from "./creator-brief";

/**
 * What the assistant can say at each step. Every answer is put together from this
 * campaign's brief, terms and dates, so it is always available, always the same, and never
 * promises anything the brand has not written.
 */
export type AssistantAnswer = {
  text?: string;
  rows?: [label: string, value: string][];
  list?: { items: string[]; tone: "do" | "avoid" | "step" };
  /** Ready wording. `use` puts it into the script, `copy` on the clipboard. */
  lines?: { items: string[]; action: "use" | "copy" };
  note?: string;
};
export type AssistantQuestion = { id: string; label: string; answer: AssistantAnswer };
type Context = { c: Campaign; p: Participation; brand: string; script: string; strict?: boolean };
type Brief = ReturnType<typeof creatorBriefFor>;

const DISCLOSURE = /#ad\b|disclos|paid.partnership|label|anzeige|werbung/i;
const sentence = (value: string) => value.replace(/[.\s]*$/, ".");

/** "Due 20 Dec 2026, 4 days from now." Nothing is added once the day has passed. */
function due(c: Campaign) {
  const days = Math.ceil((Date.parse(c.end + "T23:59:59Z") - Date.now()) / 86_400_000) - 1;
  const left = days === 0 ? ", which is today" : days === 1 ? ", which is tomorrow" : days > 1 ? `, ${days} days from now` : "";
  return `${briefDay(c.end)}${left}`;
}

export const openingLines = (c: Campaign) => [
  `One product, one honest try. Let’s see what ${c.product} does.`,
  `You asked what I’m using right now. It’s ${c.product}, so watch closely.`,
  `No filter, good light, and ${c.product}. Tell me what you think.`,
];

/** A first version to rewrite: the brand's first idea, set out scene by scene. */
export function draftScript(c: Campaign, brand: string) {
  const brief = creatorBriefFor(c);
  const idea = brief.ideas[0];
  const shows = brief.musts.filter((item) => !DISCLOSURE.test(item)).slice(0, 3);
  return [
    `#ad · Paid partnership with ${brand}`,
    `[0–3s · Hook] ${openingLines(c)[0]}`,
    `[3–15s · ${idea ? idea.title : "Product close-up"}] This is ${c.product}. ${idea ? `(On camera: ${sentence(idea.text)})` : "(On camera: show the pack, then how you use it.)"}`,
    `[15–25s · My take] Here is how it looks on me, and what I honestly think.${shows.length ? ` (Make sure we see: ${shows.map((item) => item.replace(/\.$/, "")).join("; ")}.)` : ""}`,
    `[25–30s · Call to action] Discover ${c.product} at ${brand}, and tell me how you would wear it.`,
  ].join("\n\n");
}

function disclosure(brief: Brief, brand: string): AssistantAnswer {
  const asked = brief.musts.filter((item) => DISCLOSURE.test(item));
  return {
    text: "People should see that it’s a paid partnership right away, not after a tap on “more”.",
    list: {
      tone: "do",
      items: [
        ...(asked.length ? asked : ["A clear paid-partnership label."]),
        "Switch on the platform’s own paid-partnership label too.",
      ],
    },
    note: `Not sure about the exact wording for your market? Ask ${brand} before you post.`,
  };
}

function payment({ c, p, brand }: Context): AssistantAnswer {
  if (p.stage === "paid")
    return { text: `It’s done. ${money(p.fee, c.currency)} was recorded${p.paymentDate ? ` on ${briefDay(p.paymentDate)}` : ""}.` };
  const left =
    p.stage === "published"
      ? p.paymentDetails
        ? [`${brand} approves your payment. There is nothing left for you to do.`]
        : ["Add your payment details and invoice reference above.", `${brand} approves your payment.`]
      : [
          c.type === "UGC" ? "Your content is approved and delivered." : "Your content is approved and live.",
          "You add your payment details and an invoice reference here.",
          `${brand} approves your payment.`,
        ];
  return {
    text: `Your fee is ${money(p.fee, c.currency)}. You’re paid after approved delivery and your invoice.`,
    list: { tone: "step", items: left },
  };
}

const usage = (brand: string): AssistantAnswer => ({
  text: `${brand} may use your content for 30 days on its own organic channels.`,
  list: {
    tone: "avoid",
    items: ["Paid ads are not part of this agreement.", "Using it for longer is not part of it either."],
  },
  note: `If ${brand} would like more, agree it with them first, including the fee.`,
});

/** The three questions that help most at this step; none once an invitation is declined. */
export function assistantFor(context: Context): { greeting: string; questions: AssistantQuestion[] } | null {
  const { c, p, brand, script, strict } = context;
  const brief = creatorBriefFor(c);
  const ugc = c.type === "UGC";
  const musts = brief.musts.length ? brief.musts : [`Show ${c.product} and say its name.`, "Label the paid partnership clearly."];
  const avoid = brief.avoid.length ? brief.avoid : ["Claims that are not in the brief.", "Promises about results."];
  const q = (id: string, label: string, answer: AssistantAnswer): AssistantQuestion => ({ id, label, answer });

  const summary = q("summary", "Sum up the brief", {
    text: brief.goal ?? `${brand} would like you to bring ${c.product} into your own everyday content.`,
    rows: [
      ["You create", c.deliverable],
      ["You deliver by", due(c)],
      ["You earn", money(p.fee, c.currency)],
      ...(brief.ideas.length > 1
        ? ([["Ideas to choose from", brief.ideas.map((idea) => idea.title).join(", ")]] as [string, string][])
        : []),
    ],
  });
  const careful = q("avoid", "What should I avoid?", { list: { tone: "avoid", items: avoid } });
  const include = q("include", "What must I include?", { list: { tone: "do", items: musts } });
  const label = q("label", "How do I label the ad?", disclosure(brief, brand));
  const paid = q("payment", "When do I get paid?", payment(context));
  const rights = q("usage", `How may ${brand} use it?`, usage(brand));

  const steps: Partial<Record<Stage, { greeting: string; questions: AssistantQuestion[] }>> = {
    invited: {
      greeting: "I’ve read the brief, so you can get to the point faster.",
      questions: [summary, careful, paid],
    },
    contract: {
      greeting: "Before you agree, I can explain the terms in plain words.",
      questions: [
        q("agreement", "Explain the agreement", {
          text: `You create ${c.deliverable} for ${brand} and deliver by ${due(c)}. In return you get ${money(p.fee, c.currency)}.`,
          list: {
            tone: "step",
            items: [
              `${brand} approves your script before you film, and your content before it goes ${ugc ? "out" : "live"}.`,
              "One round of changes is included.",
              "You’re paid after approved delivery and your invoice.",
            ],
          },
        }),
        rights,
        paid,
      ],
    },
    script: {
      greeting: "Let’s find a way in that sounds like you.",
      questions: [
        q("opening", "Give me an opening line", {
          lines: { items: openingLines(c), action: "use" },
          note: "Change the words until they sound like you.",
        }),
        include,
        careful,
      ],
    },
    script_review: {
      greeting: `Your script is with ${brand}. Here’s how to use the time.`,
      questions: [
        q("next", "What happens next?", {
          list: {
            tone: "step",
            items: [
              `${brand} reads your script and approves it, or leaves you a note.`,
              "A note means one round of changes. You’ll find it right here.",
              "Once it’s approved, you film and upload your content.",
            ],
          },
        }),
        q("prepare", "What can I prepare?", {
          text: "Get these ready, but wait for the approval before you film.",
          list: { tone: "do", items: musts.filter((item) => !DISCLOSURE.test(item)) },
        }),
        label,
      ],
    },
    script_revision: {
      greeting: "One round of changes, and you’re nearly there.",
      questions: [
        q("revision", "Help me plan the changes", planChanges(p, reviewScript(script, c, strict), brand)),
        q("opening", "Give me a new opening line", { lines: { items: openingLines(c), action: "use" } }),
        include,
      ],
    },
    content: {
      greeting: "Your script is approved. Ready when you are.",
      questions: [q("shots", "Give me a shot list", shotList(brief, musts)), careful, label],
    },
    content_review: {
      greeting: `Your content is with ${brand}. The hard part is done.`,
      questions: [
        q("next", "What happens next?", {
          list: {
            tone: "step",
            items: [
              `${brand} looks at your content and approves it, or leaves you a note.`,
              ugc ? "Once it’s approved, it counts as delivered." : "Once it’s approved, you publish it and share the link here.",
              "Then you add your payment details.",
            ],
          },
        }),
        ...(ugc ? [rights] : [q("caption", "Help me with the caption", caption(c, brief))]),
        paid,
      ],
    },
    content_revision: {
      greeting: "A few changes, then it’s ready.",
      questions: [
        q("revision", "Help me plan the changes", planChanges(p, [], brand)),
        q("shots", "Show me the shot list again", shotList(brief, musts)),
        careful,
      ],
    },
    publish: {
      greeting: "You’re approved. One last look before you post.",
      questions: [
        q("check", "Check before I post", {
          list: {
            tone: "do",
            items: [
              "It’s the version the brand approved, without later edits.",
              "The paid partnership is labelled at the very start.",
              ...musts.filter((item) => /\btag\b|@/i.test(item)),
              "The post is public, so the link works for everyone.",
            ],
          },
        }),
        q("caption", "Help me with the caption", caption(c, brief)),
        paid,
      ],
    },
    published: {
      greeting: "Nicely done. Only the paperwork is left.",
      questions: [
        q("invoice", "What goes on my invoice?", {
          rows: [
            ["For", `${c.title}, ${brand}`],
            ["Work", c.deliverable],
            ["Amount", money(p.fee, c.currency)],
            ["Reference", p.invoice || "Your own invoice number"],
          ],
          note: "Taxes depend on where you live and work. Your tax adviser can help with those.",
        }),
        paid,
        rights,
      ],
    },
    paid: {
      greeting: "All wrapped up. Thank you for a lovely collaboration.",
      questions: [
        q("recap", "Sum up this collaboration", {
          rows: [
            ["Campaign", c.title],
            ["You created", c.deliverable],
            ["You earned", money(p.fee, c.currency)],
            ...(p.paymentDate ? ([["Paid on", briefDay(p.paymentDate)]] as [string, string][]) : []),
          ],
        }),
        rights,
      ],
    },
  };
  return steps[p.stage] ?? null;
}

function planChanges(p: Participation, checks: ReturnType<typeof reviewScript>, brand: string): AssistantAnswer {
  const open = checks.filter((check) => !check.pass).map((check) => check.detail);
  return {
    text: p.feedback ? `${brand} wrote: “${p.feedback.trim()}”` : `${brand} asked for another look.`,
    list: {
      tone: "step",
      items: [
        "Change only what the note is about. The rest was fine.",
        ...open,
        `Send it again. If something in the note is unclear, ask ${brand} first.`,
      ],
    },
  };
}

function shotList(brief: Brief, musts: string[]): AssistantAnswer {
  const format = (brief.deliverables ?? []).filter(([label]) => /length|format|language|stories/i.test(label));
  return {
    ...(format.length && { rows: format }),
    list: { tone: "do", items: musts },
  };
}

function caption(c: Campaign, brief: Brief): AssistantAnswer {
  const suggestion = brief.caption;
  return {
    lines: {
      action: "copy",
      items: suggestion
        ? [`#ad ${suggestion.text} ${suggestion.hashtags}`]
        : [`#ad My honest take on ${c.product}. Would you try it?`, `#ad ${c.product}, the way I really use it. Save this for later.`],
    },
    note: "Make it yours, and keep the ad label at the start.",
  };
}
