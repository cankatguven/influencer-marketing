"use client";
import { creatorLocation } from "@/features/creators/creator-location";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Badge, Button, Icon, Modal } from "@/components/ui";
import { compact, type Creator } from "@/lib/model";
import { creatorOrigin } from "./creator-directory";
import { CreatorPortrait, engagementLabel, verifiedLabel } from "./creator-results";

/** The creator side panel shared by discovery and campaigns. */
export function CreatorDrawer({
  creator,
  onClose,
  headerAction,
  children,
  footer,
}: {
  creator: Creator | null;
  onClose: () => void;
  headerAction?: ReactNode;
  /** Context from the calling page, shown below the key numbers. */
  children?: ReactNode;
  footer?: ReactNode;
}) {
  const router = useRouter();
  return (
    <Modal
      open={!!creator}
      onClose={onClose}
      title={creator?.name || "Creator profile"}
      description={creator ? "@" + creator.handle : undefined}
      drawer
    >
      {creator && (
        <>
          <div className="lookup-profile-photo">
            <CreatorPortrait creator={creator} />
          </div>
          <div className="profile-heading">
            <div>
              <Badge tone={creator.source === "lookup" ? "green" : "neutral"}>
                {creatorOrigin(creator)}
              </Badge>
              <p>
                {creatorLocation(creator) && <Icon name="MapPin" size={13} />}
                {[creatorLocation(creator), creator.platform]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            {headerAction}
          </div>
          <p className="profile-bio">{creator.bio || "No bio provided."}</p>
          <div className="profile-stats">
            <div>
              <strong>{compact(creator.followers)}</strong>
              <span>Followers</span>
            </div>
            <div>
              <strong>{engagementLabel(creator)}</strong>
              <span>Engagement</span>
            </div>
            <div>
              <strong>{verifiedLabel(creator)}</strong>
              <span>Platform verified</span>
            </div>
          </div>
          {children}
          <p className="source-note">
            {creator.source === "lookup"
              ? "Based on public profile information. Collaboration fees are agreed with the creator."
              : "An illustrative creator profile for this demo."}
          </p>
          <Button
            variant="secondary"
            className="full-width profile-full-link"
            icon="ExternalLink"
            onClick={() => {
              onClose();
              router.push("/creators/" + encodeURIComponent(creator.id));
            }}
          >
            View full profile
          </Button>
          {creator.profileUrl && (
            <a
              className="text-link"
              href={creator.profileUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              View public profile <Icon name="ArrowUpRight" size={14} />
            </a>
          )}
          {footer}
        </>
      )}
    </Modal>
  );
}
