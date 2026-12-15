"use client";
import { useRef, useState } from "react";
import { Button, Card, CardHeader, Icon, Input } from "@/components/ui";
import type { Campaign } from "@/domain/types";
import { useMediaPreview } from "@/hooks/use-media-preview";
import { seededBriefs } from "@/lib/campaign-briefs";
import { saveFile, useStore } from "@/lib/store";

const MAX_SIZE = 25 * 1024 * 1024;

/** The brief as a designed PDF: the brand's own upload, or the one that came with the campaign. */
export function BriefDocument({ campaign: c }: { campaign: Campaign }) {
  const { has, updateCampaign, log, toast } = useStore();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const uploaded = c.briefFile;
  const media = useMediaPreview(uploaded?.fileId);
  const pages = uploaded ? 0 : (seededBriefs[c.id] ?? 0);
  const url = uploaded ? media?.url : pages ? `/api/briefs/${c.id}/pdf` : undefined;
  const fileName = uploaded?.name ?? `${c.id}-brief.pdf`;

  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (file.type !== "application/pdf") return setError("Choose a PDF file.");
    if (file.size > MAX_SIZE)
      return setError("Choose a PDF of up to 25 MB.");
    setSaving(true);
    try {
      const fileId = await saveFile(file);
      updateCampaign(c.id, { briefFile: { name: file.name, fileId } });
      log("Brief generation", "Brief PDF added", file.name, c.id);
      toast("Your brief is attached and saved in this browser.");
    } catch {
      setError("Could not save the PDF. Please try a smaller file.");
    } finally {
      setSaving(false);
    }
  }

  const picker = has("campaigns") && (
    <label className="btn btn-secondary">
      <Icon name={saving ? "LoaderCircle" : "Upload"} size={15} />
      {saving ? "Saving…" : url || uploaded ? "Replace PDF" : "Upload PDF"}
      <Input
        type="file"
        accept="application/pdf"
        aria-label="Brief PDF"
        hidden
        disabled={saving}
        onChange={(e) => {
          upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );

  return (
    <Card as="section" className="brief-document" aria-label="Brief document">
      <CardHeader>
        <div>
          <h3>The brief</h3>
          <p>
            {uploaded
              ? uploaded.name
              : pages
                ? `${pages} pages · Only your team sees this document`
                : "Add your designed brief as a PDF, up to 25 MB. Only your team sees it."}
          </p>
        </div>
        <div className="inline-group brief-document-actions">
          {uploaded && has("campaigns") && (
            <Button
              variant="secondary"
              icon="X"
              onClick={() => {
                updateCampaign(c.id, { briefFile: undefined });
                log("Brief generation", "Brief PDF removed", uploaded.name, c.id);
                toast("Your PDF has been removed from this campaign.");
              }}
            >
              Remove
            </Button>
          )}
          {picker}
          {url && (
            <>
              <a className="btn btn-secondary" href={url} download={fileName}>
                <Icon name="Download" size={15} />
                Download
              </a>
              <a className="btn btn-primary" href={url} target="_blank" rel="noreferrer">
                <Icon name="ExternalLink" size={15} />
                Open PDF
              </a>
            </>
          )}
        </div>
      </CardHeader>
      {error && (
        <p className="form-error brief-document-message" role="alert">
          {error}
        </p>
      )}
      {pages > 0 && <BriefPages key={c.id} campaign={c} pages={pages} />}
      {uploaded &&
        (media ? (
          <iframe className="brief-document-frame" src={media.url} title={uploaded.name} />
        ) : (
          <p className="muted brief-document-message">
            Opening your PDF. It is only available in the browser it was uploaded from.
          </p>
        ))}
    </Card>
  );
}

/** Page images instead of the browser's PDF viewer, which phones do not show inside a page. */
function BriefPages({ campaign: c, pages }: { campaign: Campaign; pages: number }) {
  const strip = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  function measure() {
    const el = strip.current;
    if (el)
      setEdge({
        start: el.scrollLeft < 8,
        end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8,
      });
  }
  function turn(direction: 1 | -1) {
    const el = strip.current;
    const page = el?.firstElementChild?.getBoundingClientRect().width ?? 0;
    el?.scrollBy({ left: direction * page, behavior: "smooth" });
  }

  return (
    <div className="brief-pages">
      <div
        className="brief-pages-strip"
        ref={strip}
        onScroll={measure}
        tabIndex={0}
        role="group"
        aria-label={`${c.title} brief, ${pages} pages`}
      >
        {Array.from({ length: pages }, (_, i) => (
          <img
            key={i}
            src={`/api/briefs/${c.id}/${i + 1}`}
            alt={`${c.title} brief, page ${i + 1} of ${pages}`}
            width={1270}
            height={1797}
            loading={i < 3 ? "eager" : "lazy"}
          />
        ))}
      </div>
      <button className="brief-pages-turn is-back" aria-label="Previous page" disabled={edge.start} onClick={() => turn(-1)}>
        <Icon name="ArrowLeft" size={18} />
      </button>
      <button className="brief-pages-turn is-next" aria-label="Next page" disabled={edge.end} onClick={() => turn(1)}>
        <Icon name="ArrowRight" size={18} />
      </button>
    </div>
  );
}
