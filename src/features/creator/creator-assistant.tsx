"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "@/components/ui";
import type { AssistantAnswer, AssistantQuestion } from "./assistant-answers";

/** Long enough to read as an answer to the question, short enough not to wait for. */
const THINKING = 450;

/**
 * The creator's assistant, below the task at every step. It stays in view at the bottom of
 * the screen while a long brief is read, and opens its answers in place.
 */
export function CreatorAssistant({
  greeting,
  questions,
  brand,
  onUse,
  onCopied,
  onAskBrand,
}: {
  greeting: string;
  questions: AssistantQuestion[];
  brand: string;
  onUse: (line: string) => void;
  onCopied: () => void;
  onAskBrand: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const answerId = useId();
  const open = questions.find((item) => item.id === openId);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Near the top of a page there is no room to open upwards, so the page moves instead.
  useEffect(() => {
    if (!openId || thinking) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.current?.scrollIntoView({ block: "nearest", behavior: calm ? "instant" : "smooth" });
  }, [openId, thinking]);

  function ask(id: string) {
    window.clearTimeout(timer.current);
    if (id === openId) return setOpenId(null);
    setOpenId(id);
    setThinking(true);
    timer.current = window.setTimeout(() => setThinking(false), THINKING);
  }

  return (
    <section ref={panel} className="creator-assistant" aria-label="AI assistant">
      <header>
        <span className="creator-assistant-mark">
          <Icon name="Sparkles" size={17} />
        </span>
        <div>
          <h3>AI assistant</h3>
          <p>{greeting}</p>
        </div>
        {open && (
          <button type="button" className="icon-btn" aria-label="Close the answer" onClick={() => setOpenId(null)}>
            <Icon name="X" size={16} />
          </button>
        )}
      </header>
      <div id={answerId} className="creator-assistant-answer" role="status" hidden={!open} tabIndex={open ? 0 : undefined} aria-label="Answer">
        {open &&
          (thinking ? (
            <span className="creator-assistant-thinking" aria-label="Reading your brief">
              <i />
              <i />
              <i />
            </span>
          ) : (
            <div key={open.id}>
              <strong>{open.label}</strong>
              <Answer answer={open.answer} onUse={onUse} onCopied={onCopied} />
            </div>
          ))}
      </div>
      {open && (
        <footer>
          <span>From your brief and terms.</span>
          <button type="button" className="text-link" onClick={onAskBrand}>
            Ask {brand} something else
          </button>
        </footer>
      )}
      <div className="creator-assistant-questions">
        {questions.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-expanded={item.id === openId}
            aria-controls={answerId}
            onClick={() => ask(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </section>
  );
}

const marks = { do: "Check", avoid: "X" } as const;

function Answer({
  answer: { text, rows, list, lines, note },
  onUse,
  onCopied,
}: {
  answer: AssistantAnswer;
  onUse: (line: string) => void;
  onCopied: () => void;
}) {
  const tone = list?.tone;
  return (
    <>
      {text && <p>{text}</p>}
      {rows && (
        <dl>
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {list &&
        (tone === "step" ? (
          <ol>
            {list.items.map((item) => (
              <li key={item}>
                <span>{item}</span>
              </li>
            ))}
          </ol>
        ) : (
          <ul className={tone === "avoid" ? "is-avoid" : ""}>
            {list.items.map((item) => (
              <li key={item}>
                <Icon name={marks[tone as "do" | "avoid"]} size={14} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ))}
      {lines?.items.map((line) => (
        <div className="creator-assistant-line" key={line}>
          <p>{line}</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              lines.action === "use" ? onUse(line) : navigator.clipboard?.writeText(line).then(onCopied, () => {})
            }
          >
            <Icon name={lines.action === "use" ? "Plus" : "Copy"} size={14} />
            {lines.action === "use" ? "Use this" : "Copy"}
          </button>
        </div>
      ))}
      {note && <small>{note}</small>}
    </>
  );
}
