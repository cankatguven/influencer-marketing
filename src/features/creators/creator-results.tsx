"use client";

import { useState } from "react";
import {
  Button,
  Card,
  Checkbox,
  Icon,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { compact, type Creator } from "@/lib/model";

export function engagementLabel(creator: Creator) {
  const value =
    creator.source === "lookup" ? creator.lookupEngagement : creator.engagement;
  return value == null ? "—" : `${value}%`;
}

export function verifiedLabel(creator: Creator) {
  return creator.lookupVerified == null
    ? "—"
    : creator.lookupVerified
      ? "Yes"
      : "No";
}

export function creatorPhoto(creator: Creator) {
  return (
    creator.photoUrl ||
    (creator.image ? `/images/${creator.image}.jpg` : undefined)
  );
}

export function CreatorPortrait({ creator }: { creator: Creator }) {
  const src = creatorPhoto(creator);
  const [failed, setFailed] = useState<string>();
  return src && failed !== src ? (
    <img
      src={src}
      alt={creator.name}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(src)}
    />
  ) : (
    <span className="lookup-card-avatar" role="img" aria-label={creator.name}>
      {creator.name
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}

export function CreatorSkeletons({
  view,
  count = 12,
}: {
  view: string;
  count?: number;
}) {
  return (
    <div
      className={view === "grid" ? "creators-grid" : "creator-list-skeletons"}
      role="status"
      aria-label="Loading creators"
    >
      {Array.from({ length: count }, (_, index) =>
        view === "grid" ? (
          <article
            key={index}
            className="creator-card creator-card-skeleton"
            aria-hidden="true"
          >
            <div className="creator-photo skeleton-block" />
            <div className="creator-body">
              <div className="skeleton-line skeleton-name" />
              <div className="skeleton-line skeleton-handle" />
              <div className="skeleton-line skeleton-location" />
              <div className="creator-stats">
                {[0, 1, 2].map((item) => (
                  <div key={item}>
                    <div className="skeleton-line skeleton-stat" />
                    <div className="skeleton-line skeleton-label" />
                  </div>
                ))}
              </div>
              <div className="creator-card-bottom">
                <div className="skeleton-line skeleton-footer" />
                <div className="skeleton-line skeleton-footer" />
              </div>
            </div>
          </article>
        ) : (
          <div key={index} className="creator-list-skeleton" aria-hidden="true">
            <div className="skeleton-block" />
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="skeleton-line" />
            ))}
          </div>
        ),
      )}
    </div>
  );
}

export function CreatorResults({
  items,
  view,
  selected,
  shortlist,
  canEdit,
  onSelect,
  onShortlist,
  onProfile,
}: {
  items: Creator[];
  view: string;
  selected: string[];
  shortlist: string[];
  canEdit: boolean;
  onSelect: (id: string) => void;
  onShortlist: (id: string) => void;
  onProfile: (creator: Creator) => void;
}) {
  if (view !== "grid")
    return (
      <Card className="table-wrap overflow-x-auto">
        <Table>
          <TableHead>
            <TableRow>
              <TableHeader>Creator</TableHeader>
              <TableHeader>Market</TableHeader>
              <TableHeader>Followers</TableHeader>
              <TableHeader>Engagement</TableHeader>
              <TableHeader>Verified</TableHeader>
              <TableHeader>Platform</TableHeader>
              <TableHeader />
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <button
                    className="creator-table-name"
                    onClick={() => onProfile(c)}
                  >
                    <span className="creator-table-avatar">
                      <CreatorPortrait creator={c} />
                    </span>
                    <span>
                      <strong>{c.name}</strong>
                      <small>
                        @{c.handle} ·{" "}
                        {c.source === "lookup"
                          ? "Creator Lookup"
                          : "Demo profile"}
                      </small>
                    </span>
                  </button>
                </TableCell>
                <TableCell>
                  {[c.city, c.country].filter(Boolean).join(", ") || "—"}
                </TableCell>
                <TableCell>{compact(c.followers)}</TableCell>
                <TableCell>{engagementLabel(c)}</TableCell>
                <TableCell>{verifiedLabel(c)}</TableCell>
                <TableCell>{c.platform}</TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    disabled={!canEdit}
                    icon={shortlist.includes(c.id) ? "Check" : "Plus"}
                    onClick={() => onShortlist(c.id)}
                  >
                    {shortlist.includes(c.id) ? "Shortlisted" : "Shortlist"}
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    );
  return (
    <div className="creators-grid">
      {items.map((c) => (
        <article
          className={`creator-card ${selected.includes(c.id) ? "is-selected" : ""}`}
          key={c.id}
        >
          <div className="creator-photo">
            <button
              className="creator-photo-link"
              onClick={() => onProfile(c)}
              aria-label={`View ${c.name}`}
            >
              <CreatorPortrait creator={c} />
            </button>
            <label className="creator-checkbox">
              <Checkbox
                checked={selected.includes(c.id)}
                onChange={() => onSelect(c.id)}
                aria-label={`Select ${c.name}`}
              />
            </label>
            <button
              className={`save-creator ${shortlist.includes(c.id) ? "saved" : ""}`}
              onClick={() => onShortlist(c.id)}
              disabled={!canEdit}
              aria-label={`${shortlist.includes(c.id) ? "Remove" : "Add"} ${c.name} ${shortlist.includes(c.id) ? "from" : "to"} shortlist`}
            >
              <Icon name="Bookmark" size={17} />
            </button>
            <span
              className={`creator-fit creator-source-${c.source === "lookup" ? "lookup" : "demo"}`}
            >
              {c.source === "lookup" ? "Creator Lookup" : "Demo profile"}
            </span>
            <span className="creator-niche">{c.platform}</span>
          </div>
          <div className="creator-body">
            <div className="creator-name">
              <button onClick={() => onProfile(c)}>{c.name}</button>
              <Icon
                name={
                  c.platform === "Instagram"
                    ? "Instagram"
                    : c.platform === "YouTube"
                      ? "Youtube"
                      : "Music2"
                }
                size={17}
              />
            </div>
            <span className="creator-handle">@{c.handle}</span>
            <div className="creator-location">
              <Icon name="MapPin" size={12} />
              {[c.city, c.country].filter(Boolean).join(", ") ||
                "Location not provided"}
            </div>
            <div className="creator-stats">
              <div>
                <strong>{compact(c.followers)}</strong>
                <small>Followers</small>
              </div>
              <div>
                <strong>{engagementLabel(c)}</strong>
                <small>Engagement</small>
              </div>
              <div>
                <strong>{verifiedLabel(c)}</strong>
                <small>Verified</small>
              </div>
            </div>
            <div className="creator-card-bottom">
              <span>
                {c.source === "lookup"
                  ? "Fee on request"
                  : `From €${c.fee.toLocaleString()}`}
              </span>
              <button onClick={() => onProfile(c)} className="text-link">
                View profile
                <Icon name="ArrowUpRight" size={14} />
              </button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
