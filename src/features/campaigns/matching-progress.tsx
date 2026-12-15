"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Icon } from "@/components/ui";
import { productImage } from "@/lib/imagery";
import type { Product } from "@/domain/types";

/** Anonymous creator positions around the product, in the order they light up. */
const NODES = [
  [112, 52, 17],
  [398, 74, 19],
  [150, 172, 19],
  [352, 184, 16],
  [46, 118, 14],
  [446, 142, 14],
  [322, 30, 14],
  [196, 22, 12],
] as const;
const CENTER = [240, 110] as const;

/** What matching does. The service reports no progress, so no step is ever marked as done. */
const WORK = [
  ["FileText", "Reads your brief"],
  ["Search", "Searches creator profiles"],
  ["Sparkles", "Scores each fit with AI"],
  ["ChartColumn", "Ranks the best matches"],
] as const;

export function MatchingProgress({
  product,
  market,
}: {
  product?: Product;
  market: string;
}) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(
      () => setSeconds(Math.floor((Date.now() - started) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, []);
  const image = product && productImage(product);

  return (
    <div className="matching-progress">
      <div className="matching-scene" aria-hidden="true">
        <svg viewBox="0 0 480 220">
          {NODES.map(([x, y], index) => (
            <line
              key={index}
              className="matching-link"
              style={{ "--order": index } as CSSProperties}
              x1={CENTER[0]}
              y1={CENTER[1]}
              x2={x}
              y2={y}
              pathLength={1}
            />
          ))}
          {NODES.map(([x, y, r], index) => (
            <g key={index} transform={`translate(${x} ${y})`}>
              <g
                className="matching-node"
                style={{ "--order": index } as CSSProperties}
              >
                <circle className="matching-node-disc" r={r} />
                <circle className="matching-node-person" r={r * 0.24} cy={-r * 0.22} />
                <path
                  className="matching-node-person"
                  d={`M${-r * 0.45} ${r * 0.5}a${r * 0.45} ${r * 0.4} 0 0 1 ${r * 0.9} 0z`}
                />
              </g>
            </g>
          ))}
        </svg>
        <div className="matching-core">
          <i />
          <i />
          <span>
            {image ? (
              <img src={image} alt="" />
            ) : (
              <Icon name="Sparkles" size={30} />
            )}
          </span>
        </div>
      </div>
      <div role="status">
        <h4>AI is matching creators to your campaign</h4>
        <p>
          {product ? `${product.name} in ${market}. ` : ""}This can take up to
          two minutes. Stay on this page while it works.
        </p>
      </div>
      <ol className="matching-work">
        {WORK.map(([icon, label], index) => (
          <li key={label} style={{ "--order": index } as CSSProperties}>
            <Icon name={icon} size={14} />
            {label}
          </li>
        ))}
      </ol>
      <div className="matching-bar" aria-hidden="true">
        <i />
      </div>
      <small className="matching-elapsed" aria-hidden="true">
        {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
      </small>
    </div>
  );
}
