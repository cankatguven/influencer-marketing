"use client";
import { useState, type ReactNode } from "react";
import { Button, Icon, Modal } from "@/components/ui";
import type { Campaign } from "@/domain/types";
import { BriefPages } from "@/features/campaigns/brief-document";
import { useImagery } from "@/lib/imagery";
import { creatorBriefFor } from "./creator-brief";

/** The whole brief as a creator reads it: on the invitation, and later from the side panel. */
export function CreatorBriefView({ campaign: c }: { campaign: Campaign }) {
  const [reading, setReading] = useState(false);
  const imagery = useImagery();
  const brief = creatorBriefFor(c);
  const files = `/api/creator-briefs/${c.id}`;
  const facts = [
    ["Audience", brief.audience],
    ["Key message", brief.message],
    ["Tone", brief.tone],
  ].filter((fact): fact is [string, string] => !!fact[1]);

  return (
    <div className="creator-brief">
      {brief.pdfPages && (
        <div className="creator-brief-file">
          <button type="button" className="creator-brief-cover" aria-label="View the brief pages" onClick={() => setReading(true)}>
            <img src={`${files}/1`} alt="" width={1270} height={1796} />
          </button>
          <div>
            <strong>Your creator brief</strong>
            <span>PDF · {brief.pdfPages} pages</span>
          </div>
          <div className="creator-brief-file-actions">
            <Button variant="secondary" icon="Eye" onClick={() => setReading(true)}>
              View pages
            </Button>
            <a className="btn btn-ghost" href={`${files}/pdf`} target="_blank" rel="noreferrer">
              <Icon name="ExternalLink" size={15} />
              Open PDF
            </a>
          </div>
          <Modal open={reading} onClose={() => setReading(false)} title="Your creator brief" description={c.title} wide>
            {reading && <BriefPages title={`${c.title} creator brief`} pages={brief.pdfPages} src={files} />}
          </Modal>
        </div>
      )}

      <Part title={brief.greeting?.title ?? "The idea, in their words"}>
        {brief.greeting && <p>{brief.greeting.text}</p>}
        {brief.text && <p className="creator-brief-words">{brief.text}</p>}
        {brief.goal && <p>{brief.goal}</p>}
        {facts.length > 0 && <Rows items={facts} />}
      </Part>

      <Part title="The product">
        <div className="creator-brief-product">
          <img src={brief.productImage ? `${files}/${brief.productImage}` : imagery.product(c.productId)} alt={c.product} />
          <div>
            <strong>{c.product}</strong>
            {brief.product && <p>{brief.product}</p>}
          </div>
        </div>
      </Part>

      {brief.ideas.length > 0 && (
        <Part title="Make it yours" hint={brief.ideas.length > 1 ? "Starting points. Choose the one that feels natural to you." : undefined}>
          <ul className="creator-brief-ideas" aria-label="Creative ideas">
            {brief.ideas.map((idea, index) => (
              <li key={idea.title}>
                {idea.image && <img src={`${files}/${idea.image}`} alt="" width={840} height={664} loading="lazy" />}
                <div>
                  {brief.ideas.length > 1 && <span>{String(index + 1).padStart(2, "0")}</span>}
                  <strong>{idea.title}</strong>
                  <p>{idea.text}</p>
                </div>
              </li>
            ))}
          </ul>
          {brief.ideasNote && <p className="creator-brief-note">{brief.ideasNote}</p>}
        </Part>
      )}

      <Part title="What you’ll create">
        <Rows items={brief.deliverables} />
      </Part>

      {(brief.musts.length > 0 || brief.avoid.length > 0) && (
        <div className="creator-brief-rules">
          {brief.musts.length > 0 && (
            <Part title="Must-haves">
              <Checks items={brief.musts} icon="Check" label="Must-haves" />
            </Part>
          )}
          {brief.avoid.length > 0 && (
            <Part title="Please avoid">
              <Checks items={brief.avoid} icon="X" label="Please avoid" />
            </Part>
          )}
        </div>
      )}

      {brief.caption && (
        <Part title="Caption inspiration">
          <blockquote className="creator-brief-caption">
            <p>{brief.caption.text}</p>
            <span>{brief.caption.hashtags}</span>
          </blockquote>
          <p className="creator-brief-note">{brief.caption.note}</p>
        </Part>
      )}

      <Part title="How it works" hint={brief.approval}>
        <ol className="creator-brief-steps">
          {brief.steps.map((step) => (
            <li key={step.title}>
              <strong>{step.title}</strong>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
      </Part>

      {!!brief.dates?.length && (
        <Part title="Key dates">
          <Rows items={brief.dates} />
        </Part>
      )}

      {(brief.partnership || !!brief.notes?.length) && (
        <Part title="Good to know">
          {brief.partnership && <p>{brief.partnership}</p>}
          {!!brief.notes?.length && <Rows items={brief.notes.map((note) => [note.title, note.text])} />}
        </Part>
      )}
    </div>
  );
}

function Part({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="creator-brief-part" aria-label={title}>
      <h3>{title}</h3>
      {hint && <p>{hint}</p>}
      {children}
    </section>
  );
}

export function Rows({ items }: { items: [label: string, value: string][] }) {
  return (
    <dl className="creator-brief-rows">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Checks({ items, icon, label }: { items: string[]; icon: "Check" | "X"; label: string }) {
  return (
    <ul className={`creator-brief-checks ${icon === "X" ? "is-avoid" : ""}`} aria-label={label}>
      {items.map((item) => (
        <li key={item}>
          <Icon name={icon} size={14} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}
