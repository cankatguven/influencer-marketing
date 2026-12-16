"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { Icon } from "@/components/ui";
import type { MatchDetails } from "@/domain/types";

/** Word widths per line, so the placeholder reads as text and not as a loading bar. */
const LINES = [
  [13, 8, 19, 6, 24, 15],
  [21, 11, 7, 17, 14, 18],
  [9, 23, 12, 20, 6, 16],
  [17, 7, 15, 10, 25, 12],
  [12, 20, 9, 18, 7, 14],
  [8, 16, 22, 11, 13, 10],
  [19, 10, 14, 8, 21, 9],
  [11, 24, 7, 16],
];
/** Words that light up in turn, like topics found while reading: "line:word". */
const FINDS = ["0:2", "2:1", "4:3", "1:4", "6:4", "5:2"];
const STEP = 1_700;

/** Shown while recent captions load. The steps move on with time and stop at the last one. */
export function MatchReading({ product }: { product?: string }) {
  const steps = [
    "Reading their recent posts",
    "Finding the topics they return to",
    `Comparing them with ${product ?? "your campaign"}`,
    "Putting it into words",
  ];
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setStep((now) => Math.min(now + 1, steps.length - 1)), STEP);
    return () => clearInterval(timer);
  }, [steps.length]);
  return (
    <div className="match-reading">
      <p className="sr-only" role="status">
        Reading their recent posts…
      </p>
      <div className="match-reading-step" aria-hidden="true">
        <i>
          <Icon name="Sparkles" size={13} />
        </i>
        <span key={step}>{steps[step]}…</span>
      </div>
      <div className="match-reading-text" aria-hidden="true">
        {LINES.map((words, line) => (
          <div key={line}>
            {words.map((width, word) => {
              const order = FINDS.indexOf(`${line}:${word}`);
              return (
                <i
                  key={word}
                  className={order < 0 ? undefined : "is-found"}
                  style={{ "--order": order, width: `${width}%` } as CSSProperties}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The finished text, written in word by word. The whole text is in the page from the start. */
export function MatchCommentary({ reason }: { reason: NonNullable<MatchDetails["explanation"]> }) {
  const text = reason.commentary.split(" ");
  const check = reason.check ? reason.check.split(" ") : [];
  // The same total time for a short and a long text.
  const pace = Math.min(24, 1_500 / (text.length + check.length));
  const write = (words: string[], from: number) =>
    words.map((word, index) => (
      <span key={index} style={{ animationDelay: `${Math.round((from + index) * pace)}ms` }}>
        {word}{" "}
      </span>
    ));
  return (
    <div className="match-text">
      <p>{write(text, 0)}</p>
      {check.length > 0 && (
        <p>
          <b>{write(["Worth", "checking."], text.length)}</b>
          {write(check, text.length + 2)}
        </p>
      )}
    </div>
  );
}
