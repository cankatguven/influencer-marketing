"use client";
import { useEffect, useRef, useState } from "react";
import { Card, CardHeader, Icon, Input } from "@/components/ui";
import type { Campaign } from "@/domain/types";
import { creatorDirectory } from "@/features/creators/creator-directory";
import { useSessionState } from "@/hooks/use-session-state";
import { uid } from "@/lib/model";
import { useStore } from "@/lib/store";
import { answerCampaign, campaignQuestions, type CampaignAnswer } from "./campaign-insights";

type Exchange = { id: string; question: string; answer: CampaignAnswer };
const KEEP = 12;
const icons = { good: "Check", bad: "AlertCircle", info: "Info" } as const;

/** Questions about this campaign's results, answered where the results are. */
export function CampaignWhy({ campaign }: { campaign: Campaign }) {
  const { tenant, campaigns, runAI, busy, has, log } = useStore();
  const [thread, setThread] = useSessionState<Exchange[]>(`why:${tenant.id}:${campaign.id}`, []);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  const disabled = !!busy || !has("campaigns");

  // Only after a question of this visit: opening the tab must not move the page.
  useEffect(() => {
    if (asked.current) end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [thread.length, pending]);

  async function ask(text: string) {
    const value = text.trim();
    if (!value || disabled) return;
    asked.current = true;
    setPending(value);
    await runAI("reporting", () => {
      const answer = answerCampaign(value, {
        campaign,
        creators: creatorDirectory(tenant),
        product: tenant.products.find((item) => item.id === campaign.productId),
        others: campaigns,
      });
      setThread((previous) => [...previous, { id: uid(), question: value, answer }].slice(-KEEP));
      setQuestion("");
      log("Reporting & insights", "Campaign question answered", value, campaign.id);
    });
    setPending("");
  }

  return (
    <Card as="section" className="ask-panel why-panel" aria-label="Why it worked">
      <CardHeader>
        <div>
          <h3>Why it worked</h3>
          <p>Ask about this campaign. Answers use its results, creators, budget and brief.</p>
        </div>
        {thread.length > 0 ? (
          <button className="text-link" disabled={!!busy} onClick={() => setThread([])}>
            Clear
          </button>
        ) : (
          <Icon name="Sparkles" size={22} />
        )}
      </CardHeader>
      {(thread.length > 0 || pending) && (
        <div className="why-thread" role="log" aria-label="Campaign conversation">
          {thread.map((item) => (
            <article key={item.id}>
              <p className="why-question">{item.question}</p>
              <div className="why-answer">
                <p>{item.answer.lead}</p>
                <ul>
                  {item.answer.points.map((point) => (
                    <li key={point.title} className={`why-${point.tone}`}>
                      <Icon name={icons[point.tone]} size={14} />
                      <div>
                        <strong>{point.title}</strong>
                        <span>{point.text}</span>
                      </div>
                    </li>
                  ))}
                </ul>
                {item.answer.note && <small>{item.answer.note}</small>}
              </div>
            </article>
          ))}
          {pending && (
            <article>
              <p className="why-question">{pending}</p>
              <p className="why-loading">
                <Icon name="LoaderCircle" size={14} className="profile-spin" />
                Reading the campaign…
              </p>
            </article>
          )}
          <div ref={end} />
        </div>
      )}
      <div className="suggestion-chips">
        {campaignQuestions(campaign)
          .filter((item) => item !== pending && !thread.some((entry) => entry.question === item))
          .map((item) => (
            <button key={item} disabled={disabled} onClick={() => ask(item)}>
              {item}
              <Icon name="ArrowUpRight" size={13} />
            </button>
          ))}
      </div>
      <form
        className="ask-input"
        onSubmit={(event) => {
          event.preventDefault();
          ask(question);
        }}
      >
        <Input
          value={question}
          maxLength={300}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about this campaign…"
          aria-label="Ask about this campaign"
        />
        <button aria-label="Ask" disabled={!question.trim() || disabled}>
          <Icon name={busy === "reporting" ? "LoaderCircle" : "ArrowUp"} size={18} />
        </button>
      </form>
      <span className="source-note">
        Demo analysis of the data saved in dubme · 5 credits per question
      </span>
    </Card>
  );
}
