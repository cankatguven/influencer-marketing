"use client";
import { useMediaPreview } from "@/hooks/use-media-preview";

import { Icon } from "@/components/ui";
import { type Participation } from "@/lib/model";

export function MediaPreview({
  participation: p,
  creatorId,
  large = false,
}: {
  participation: Participation;
  creatorId: string;
  large?: boolean;
}) {
  const media = useMediaPreview(p.fileId);
  return (
    <div className={`media-preview ${large ? "large" : ""}`}>
      {media?.type.startsWith("video") ? (
        <video src={media.url} controls playsInline />
      ) : (
        <img
          src={media?.url || `/images/creator-${creatorId}.jpg`}
          alt={p.fileName || "Illustrative creator content preview"}
        />
      )}
      <span className="media-label">
        <Icon name="Clapperboard" size={13} />
        {p.fileName || "Sample creator content"}
      </span>
      {!media && (
        <span className="sample-image-label">Illustrative preview</span>
      )}
    </div>
  );
}
