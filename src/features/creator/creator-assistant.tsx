"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Icon, Input } from "@/components/ui";
import type { AssistantAnswer, AssistantQuestion } from "./assistant-answers";

/** Long enough to read as an answer to the question, short enough not to wait for. */
const THINKING = 450;
/** The question the creator typed, as opposed to a suggested one. */
const OWN = "own";

/**
 * The creator's assistant, below the task at every step. It stays in view at the bottom of
 * the screen while a long brief is read, and opens its answers in place.
 */
export function CreatorAssistant({
  greeting,
  questions,
  answer,
  brand,
  onUse,
  onCopied,
  onAskBrand,
}: {
  greeting: string;
  questions: AssistantQuestion[];
  answer: (question: string) => AssistantAnswer;
  brand: string;
  onUse: (line: string) => void;
  onCopied: () => void;
  onAskBrand: () => void;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [thinking, setThinking] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const answerId = useId();
  // Looked up on every render, so feedback follows the script while it is being changed.
  const open = openId === OWN ? { id: `${OWN}:${asked}`, label: asked, answer: answer(asked) } : questions.find((item) => item.id === openId);
  const panel = useRef<HTMLElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Near the top of a page there is no room to open upwards, so the page moves instead.
  useEffect(() => {
    if (!openId || thinking) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.current?.scrollIntoView({ block: "nearest", behavior: calm ? "instant" : "smooth" });
  }, [openId, asked, thinking]);

  function ask(id: string) {
    window.clearTimeout(timer.current);
    if (id === openId && id !== OWN) return setOpenId(null);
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
      <form
        className="creator-assistant-ask"
        onSubmit={(event) => {
          event.preventDefault();
          if (!question.trim()) return;
          setAsked(question.trim());
          setQuestion("");
          ask(OWN);
        }}
      >
        <Input
          value={question}
          maxLength={300}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask about your script, content or brief…"
          aria-label="Ask the assistant"
        />
        <button aria-label="Ask" disabled={!question.trim()}>
          <Icon name="ArrowUp" size={18} />
        </button>
      </form>
    </section>
  );
}

const pointIcons = { good: "CheckCircle2", fix: "AlertCircle", idea: "Lightbulb" } as const;
const marks = { do: "Check", avoid: "X", look: "Eye" } as const;

function Answer({
  answer: { text, rows, points, list, lines, note },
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
      {points && (
        <ul className="creator-assistant-points">
          {points.map((point) => (
            <li key={point.title} className={`is-${point.tone}`}>
              <Icon name={pointIcons[point.tone]} size={16} />
              <div>
                <b>{point.title}</b>
                <span>{point.text}</span>
              </div>
            </li>
          ))}
        </ul>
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
          <ul className={tone === "do" ? "" : `is-${tone}`}>
            {list.items.map((item) => (
              <li key={item}>
                <Icon name={marks[tone as keyof typeof marks]} size={14} />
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
