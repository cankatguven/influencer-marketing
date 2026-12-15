import { stageLabel } from "@/domain/config";
import type { Campaign, Creator, Participation, Product } from "@/domain/types";
import { compact, money, price } from "@/lib/format";

/**
 * Answers questions about one campaign from its own records: results, creators, fees,
 * brief and product. No model is called. Results are tracked for the campaign as a
 * whole, so reasons are called likely and a creator's share is called an estimate.
 */
export type CampaignAnswer = {
  lead: string;
  points: { tone: "good" | "bad" | "info"; title: string; text: string }[];
  note?: string;
};
type Context = {
  campaign: Campaign;
  creators: readonly Creator[];
  product?: Product;
  /** The brand's other campaigns, for comparison. */
  others: readonly Campaign[];
};
type Person = { creator: Creator; part: Participation; rate: number | null; expected: number };
type Point = CampaignAnswer["points"][number];

const done = (part: Participation) => part.stage === "published" || part.stage === "paid";
const measured = (c: Campaign) => !c.publicInfo && c.reach > 0 && c.participants.some(done);
const list = (items: string[]) =>
  items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
const percent = (value: number) => `${Math.round(value * 10) / 10}%`;
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
const be = (items: unknown[]) => (items.length === 1 ? "is" : "are");
const beautyCare = ["Beauty", "Skincare"];
const regions: Record<string, string[]> = { DACH: ["Germany", "Austria", "Switzerland"] };
/** Differences in engagement below this many points are treated as the same. */
const SAME = 0.3;

function people({ campaign, creators }: Context): Person[] {
  return campaign.participants.flatMap((part) => {
    const creator = creators.find((item) => item.id === part.creatorId);
    if (!creator || part.stage === "declined") return [];
    const rate = creator.source === "lookup" ? (creator.lookupEngagement ?? null) : creator.engagement;
    return [{ creator, part, rate, expected: (creator.followers * (rate ?? 0)) / 100 }];
  });
}
const followers = (group: Person[]) => group.reduce((sum, item) => sum + item.creator.followers, 0);
const fees = (group: Person[]) => group.reduce((sum, item) => sum + item.part.fee, 0);
/** What these creators usually see, weighted by audience; null when a rate is unknown. */
const usualRate = (group: Person[]) =>
  group.length && group.every((item) => item.rate !== null) && followers(group)
    ? (group.reduce((sum, item) => sum + item.expected, 0) / followers(group)) * 100
    : null;
const inMarket = (creator: Creator, market: string) =>
  (regions[market] ?? [market]).includes(creator.country);
const fitsProduct = (creator: Creator, product: Product) =>
  creator.category === product.category ||
  (beautyCare.includes(creator.category) && beautyCare.includes(product.category));
const names = (group: Person[]) => list(group.map((item) => item.creator.name));
const compare = (value: number, base: number) =>
  value - base > SAME ? "above" : base - value > SAME ? "below" : "in line with";

/** The first full sentence of the brief, when it is short enough to quote. */
function idea(brief: string) {
  const line = brief.split("\n").find((item) => /[a-z]/.test(item) && /[.!?]/.test(item)) ?? "";
  const sentence = line.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? "";
  return sentence.length >= 20 && sentence.length <= 180 ? sentence : "";
}

export function campaignQuestions(campaign: Campaign) {
  return measured(campaign)
    ? [
        "Why did this campaign perform this way?",
        "Which creator contributed most?",
        "Was the budget well spent?",
        "What should we change next time?",
      ]
    : [
        "What is still missing for results?",
        "Which creator looks most promising?",
        "How is the budget planned?",
        "What should we watch before launch?",
      ];
}

function marketPoint(group: Person[], market: string): Point[] {
  if (!group.length || !market || market === "Global") return [];
  const local = group.filter((item) => inMarket(item.creator, market));
  const away = group.filter((item) => !inMarket(item.creator, market) && item.creator.country);
  if (!local.length && !away.length) return [];
  return [
    {
      tone: local.length ? (away.length ? "info" : "good") : "bad",
      title: "Market",
      text: [
        local.length && `${names(local)} ${be(local)} based in the campaign market, ${market}.`,
        away.length &&
          `${names(away)} ${be(away)} based elsewhere (${list([...new Set(away.map((item) => item.creator.country))])}), so part of the audience may be outside ${market}.`,
      ]
        .filter(Boolean)
        .join(" "),
    },
  ];
}

function topicPoint(group: Person[], product?: Product): Point[] {
  if (!group.length || !product) return [];
  const known = group.filter((item) => item.creator.source !== "lookup");
  const close = known.filter((item) => fitsProduct(item.creator, product));
  const other = known.filter((item) => !close.includes(item));
  if (!known.length) return [];
  return [
    {
      tone: close.length ? (other.length ? "info" : "good") : "bad",
      title: "Creator fit",
      text: [
        close.length && `${names(close)} regularly ${close.length === 1 ? "covers" : "cover"} ${list([...new Set(close.map((item) => item.creator.category.toLowerCase()))])}, close to ${product.name}.`,
        other.length && `${names(other)} mainly ${other.length === 1 ? "covers" : "cover"} ${list([...new Set(other.map((item) => item.creator.category.toLowerCase()))])}, which is further from the product.`,
      ]
        .filter(Boolean)
        .join(" "),
    },
  ];
}

function status(context: Context, group: Person[]): CampaignAnswer {
  const live = group.filter((item) => done(item.part));
  if (!group.length)
    return {
      lead: "It is too early to judge this campaign: no creators are on board yet.",
      points: [{ tone: "info", title: "Next step", text: "Approve a shortlist and invite the first creators." }],
    };
  const usual = usualRate(group);
  return {
    lead: live.length
      ? "The first content is published, but no results have been recorded yet. It is too early to say what worked."
      : "It is too early to say what worked: nothing has been published yet.",
    points: [
      ...group.map(({ creator, part }): Point => ({
        tone: done(part) ? "good" : "info",
        title: creator.name,
        text: `${stageLabel[part.stage]}.`,
      })),
      ...(usual !== null
        ? [
            {
              tone: "info" as const,
              title: "What to compare with later",
              text: `These creators usually see ${percent(usual)} engagement across ${compact(followers(group))} combined followers.`,
            },
          ]
        : []),
    ],
    note: "Ask again once the first posts are live and results come in.",
  };
}

function why(context: Context, group: Person[], live: Person[]): CampaignAnswer {
  const { campaign: c, product, others } = context;
  const usual = usualRate(live);
  const peers = others.filter((item) => item.id !== c.id && measured(item));
  const average = peers.length ? peers.reduce((sum, item) => sum + item.engagement, 0) / peers.length : null;
  const open = group.length - live.length;
  const parts = [
    usual !== null && `${compare(c.engagement, usual)} what ${live.length === 1 ? `${live[0].creator.name} usually sees` : "these creators usually see"} (${percent(usual)})`,
    average !== null &&
      `${compare(c.engagement, average)} ${peers.length === 1 ? `your other campaign with results, ${peers[0].title}` : `the average of your ${peers.length} other campaigns with results`} (${percent(average)})`,
  ].filter((item): item is string => !!item);
  const quote = idea(c.brief);
  const all = followers(live);
  return {
    lead:
      (open ? `An early read, with ${live.length} of ${group.length} collaborations live. ` : "") +
      (parts.length
        ? `Engagement of ${percent(c.engagement)} is ${parts.join(", and ")}.`
        : `The campaign reached ${compact(c.reach)} people with ${percent(c.engagement)} engagement.`),
    points: [
      ...topicPoint(live, product),
      ...marketPoint(live, c.market),
      ...(quote
        ? [{ tone: "info" as const, title: "The idea", text: `The brief led with one clear task: “${quote}”` }]
        : []),
      ...(all
        ? [
            {
              tone: "info" as const,
              title: "Reach",
              text: `${compact(c.reach)} people reached, against ${compact(all)} ${live.length === 1 ? `followers of ${live[0].creator.name}` : "combined followers of the creators who published"}.`,
            },
          ]
        : []),
      ...(product && product.trend > 0
        ? [
            {
              tone: "good" as const,
              title: "Product interest",
              text: `Sample interest in ${product.name} is up ${product.trend}%, which may have helped.`,
            },
          ]
        : []),
    ],
    note: "These are likely reasons, not proof. Results are tracked for the whole campaign, and sales are not measured.",
  };
}

function creatorsAnswer(context: Context, group: Person[], live: Person[]): CampaignAnswer {
  const c = context.campaign;
  const pool = (live.length ? live : group).slice().sort((a, b) => b.expected - a.expected);
  if (!pool.length) return status(context, group);
  const [top] = pool;
  const rated = pool.filter((item) => item.expected > 0);
  const points = pool.map(
    ({ creator, rate, expected, part }): Point => ({
      tone: rated.length > 1 && creator.id === top.creator.id ? "good" : "info",
      title: creator.name,
      text:
        rate === null
          ? `${compact(creator.followers)} followers; the usual engagement is not known. Fee ${money(part.fee, c.currency)}.`
          : `${compact(creator.followers)} followers at ${rate}% usual engagement, about ${compact(expected)} interactions per post. Fee ${money(part.fee, c.currency)}.`,
    }),
  );
  if (live.length === 1)
    return {
      lead: `${top.creator.name} is the only creator with published work so far, so the tracked results come from this collaboration.`,
      points,
      ...(group.length > 1 && { note: `${plural(group.length - 1, "other collaboration")} ${group.length === 2 ? "is" : "are"} still in progress.` }),
    };
  return {
    lead: !rated.length
      ? "The usual engagement of these creators is not known, so there is no fair way to rank them yet."
      : live.length
        ? `${top.creator.name} most likely contributed the most, judging by audience size and usual engagement.`
        : `${top.creator.name} looks most promising on paper, judging by audience size and usual engagement.`,
    points,
    note: live.length
      ? "This is an estimate. Results are tracked for the whole campaign, not per creator."
      : "This is an expectation, not a result. Nothing has been published yet.",
  };
}

function budget(context: Context, group: Person[], live: Person[]): CampaignAnswer {
  const { campaign: c, others } = context;
  const committed = fees(group);
  const left = c.budget - committed;
  const share = (value: number) => (c.budget ? ` (${Math.round((value / c.budget) * 100)}%)` : "");
  const cost = (item: Campaign, amount: number) => (amount / item.reach) * 1000;
  const results = measured(c);
  const own = results ? cost(c, fees(live)) : null;
  const peers = others
    .filter((item) => item.id !== c.id && item.currency === c.currency && measured(item))
    .map((item) => ({
      title: item.title,
      cost: cost(item, item.participants.filter(done).reduce((sum, part) => sum + part.fee, 0)),
    }));
  const average = peers.length ? peers.reduce((sum, item) => sum + item.cost, 0) / peers.length : null;
  const value = live
    .filter((item) => item.expected > 0 && item.part.fee > 0)
    .sort((a, b) => a.part.fee / a.expected - b.part.fee / b.expected);
  return {
    lead:
      own !== null
        ? `Published work cost ${money(fees(live), c.currency)} in creator fees, or ${price(own)} per 1,000 people reached.`
        : `${money(committed, c.currency)} of the ${money(c.budget, c.currency)} budget is committed to ${plural(group.length, "creator")}. There is no reach to set against it yet.`,
    points: [
      ...(own !== null && average !== null
        ? [
            {
              tone: own <= average ? ("good" as const) : ("bad" as const),
              title: "Compared with your other work",
              text: `${peers.length === 1 ? `${peers[0].title} cost` : `Your ${peers.length} other campaigns with results average`} ${price(average)} per 1,000 people reached, so this one was ${own <= average ? "more" : "less"} efficient on fees.`,
            },
          ]
        : []),
      {
        tone: left < 0 ? "bad" : "info",
        title: left < 0 ? "Over budget" : "Still available",
        text:
          left < 0
            ? `Agreed fees exceed the budget by ${money(-left, c.currency)}.`
            : `${money(left, c.currency)}${share(left)} of the ${money(c.budget, c.currency)} budget is not committed to creators.`,
      },
      ...(value.length > 1
        ? [
            {
              tone: "good" as const,
              title: "Best value on paper",
              text: `${value[0].creator.name}, with the lowest fee for the interactions this audience usually brings.`,
            },
          ]
        : []),
    ],
    note: "Creator fees only. Paid media, production and sales are not included.",
  };
}

function next(context: Context, group: Person[], live: Person[]): CampaignAnswer {
  const { campaign: c, product } = context;
  const pool = live.length ? live : group;
  const top = pool.filter((item) => item.expected > 0).sort((a, b) => b.expected - a.expected)[0];
  const open = group.filter((item) => !done(item.part));
  const away = c.market && c.market !== "Global" ? pool.filter((item) => !inMarket(item.creator, c.market)) : [];
  const far = product ? pool.filter((item) => item.creator.source !== "lookup" && !fitsProduct(item.creator, product)) : [];
  const left = c.budget - fees(group);
  const average = group.length ? fees(group) / group.length : 0;
  const more = average ? Math.floor(left / average) : 0;
  const points: Point[] = [
    ...(open.length && live.length
      ? [{ tone: "info" as const, title: "Wait for the rest", text: `${plural(open.length, "collaboration")} ${be(open)} still in progress. Judge the campaign once everything is live.` }]
      : []),
    ...(top && (live.length > 1 || (live.length && !open.length))
      ? [{ tone: "good" as const, title: "Keep", text: `Work with ${top.creator.name} again. Audience and usual engagement make this the strongest starting point.` }]
      : []),
    ...(away.length
      ? [{ tone: "bad" as const, title: "Get closer to the market", text: `${names(away)} ${be(away)} not based in ${c.market}. Ask for audience location, or add local creators.` }]
      : []),
    ...(far.length
      ? [{ tone: "bad" as const, title: "Tighten the creator fit", text: `${names(far)} mainly ${far.length === 1 ? "covers" : "cover"} ${list([...new Set(far.map((item) => item.creator.category.toLowerCase()))])}. Prefer creators who already talk about ${product!.category.toLowerCase()}.` }]
      : []),
    ...(more > 0
      ? [{ tone: "info" as const, title: "Use the open budget", text: `${money(left, c.currency)} is still available, enough for about ${plural(more, "more collaboration")} at the average fee of ${money(average, c.currency)}.` }]
      : []),
    { tone: "info", title: "Measure per creator", text: "Give every creator a tracked link or code. Then results and sales can be traced to a person, not only to the campaign." },
  ];
  return {
    lead: live.length
      ? "Keep what is closest to the product and the market, and make the next results easier to trace."
      : "Nothing is live yet, so these points can still be changed before launch.",
    points,
  };
}

export function answerCampaign(question: string, context: Context): CampaignAnswer {
  const text = question.toLowerCase();
  const group = people(context);
  const live = group.filter((item) => done(item.part));
  const results = measured(context.campaign);
  const named = group.some((item) => text.includes(item.creator.name.split(" ")[0].toLowerCase()));

  if (/\b(sales?|sold|revenue|roi|profit\w*|conver\w+)\b/.test(text))
    return {
      lead: "Sales are not measured for this campaign, so there is no honest answer to that yet.",
      points: [
        ...(results
          ? [{ tone: "info" as const, title: "What is known", text: `${compact(context.campaign.reach)} people reached with ${percent(context.campaign.engagement)} engagement.` }]
          : []),
        { tone: "info", title: "How to find out", text: "Give every creator a tracked link or discount code next time and compare the orders." },
      ],
    };
  if (named || /creator|influencer|\bwho\b|contribut/.test(text)) return creatorsAnswer(context, group, live);
  if (/budget|\bspen[dt]|\bcosts?\b|\bfees?\b|\bpric|expens|\bworth\b|money|\bpaid\b/.test(text)) return budget(context, group, live);
  if (/\bnext\b|improv|\bchange|better|recommend|\bshould\b|differently|\blearn|\bwatch\b/.test(text)) return next(context, group, live);
  if (/\bwhy\b|\bwork|perform|result|engag|\breach|success|fail|\bgood\b|\bbad\b|reason|status|missing|market|audience|happen/.test(text))
    return results ? why(context, group, live) : status(context, group);
  const known = results ? why(context, group, live) : status(context, group);
  return {
    lead: "The campaign data does not answer that directly. You can ask about performance, creators, the budget or what to change next time.",
    points: [{ tone: "info", title: "What it does show", text: known.lead }],
  };
}
