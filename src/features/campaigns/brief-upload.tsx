"use client";

import { useRef, useState, type DragEvent } from "react";
import { Button, Icon, Input } from "@/components/ui";
import { useMediaPreview } from "@/hooks/use-media-preview";
import { briefFileProblem, readBriefPdf } from "@/lib/brief-pdf";
import { fileSize } from "@/lib/format";
import { saveFile } from "@/lib/store";

export type UploadedBrief = {
  name: string;
  fileId: string;
  size: number;
  pages: number;
  /** What happened to the text: added, cut at the limit, or none found (a scan). */
  text: "added" | "shortened" | "none";
  /** The text this upload replaced, so the brand can take it back. */
  replaced?: string;
};

/** Starts a brief from the brand's own PDF: keeps the file and fills in its text. */
export function BriefUpload({
  file,
  brief,
  onFile,
  onBrief,
}: {
  file: UploadedBrief | null;
  brief: string;
  onFile: (file: UploadedBrief | null) => void;
  onBrief: (text: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  // The brand can keep typing while a PDF is being read.
  const current = useRef(brief);
  current.current = brief;
  const [reading, setReading] = useState("");
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");
  const media = useMediaPreview(file?.fileId);

  async function upload(picked?: File) {
    if (!picked || reading) return;
    const problem = briefFileProblem(picked);
    setError(problem);
    if (problem) return;
    setReading(picked.name);
    try {
      const pdf = await readBriefPdf(picked);
      let fileId: string;
      try {
        fileId = await saveFile(picked);
      } catch {
        throw new Error("Could not save the PDF in this browser. Please try a smaller file.");
      }
      onFile({
        name: picked.name,
        fileId,
        size: picked.size,
        pages: pdf.pages,
        text: !pdf.text ? "none" : pdf.shortened ? "shortened" : "added",
        replaced: pdf.text && current.current.trim() ? current.current : undefined,
      });
      if (pdf.text) onBrief(pdf.text);
    } catch (problem) {
      setError(
        problem instanceof Error ? problem.message : "This PDF could not be read.",
      );
    } finally {
      setReading("");
    }
  }

  const drop = {
    onDragOver: (event: DragEvent) => {
      event.preventDefault();
      setOver(true);
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node)) setOver(false);
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      setOver(false);
      upload(event.dataTransfer.files[0]);
    },
  };

  return (
    <section className="brief-upload" aria-label="Upload brief">
      <div
        className={`brief-upload-box ${file && !reading ? "has-file" : ""} ${over ? "is-over" : ""}`}
        {...drop}
      >
        <span className={`brief-upload-icon ${reading ? "loading" : ""}`}>
          <Icon
            name={reading ? "LoaderCircle" : file ? "FileText" : "Upload"}
            size={18}
            />
        </span>
        <div className="brief-upload-copy" role="status">
          {reading ? (
            <>
              <strong>Reading your brief…</strong>
              <p>{reading}</p>
            </>
          ) : file ? (
            <>
              <strong title={file.name}>{file.name}</strong>
              <p>
                {file.pages} {file.pages === 1 ? "page" : "pages"} ·{" "}
                {fileSize(file.size)} · Attached to this campaign
              </p>
            </>
          ) : (
            <>
              <strong>Already have a brief?</strong>
              <p>Drop your PDF here and we’ll fill in the text below. Up to 25 MB.</p>
            </>
          )}
        </div>
        {!reading && (
          <div className="brief-upload-actions">
            {file && media && (
              <a className="btn btn-ghost" href={media.url} target="_blank" rel="noreferrer">
                Open
              </a>
            )}
            <Button
              variant={file ? "ghost" : "secondary"}
              icon={file ? undefined : "Upload"}
              onClick={() => input.current?.click()}
            >
              {file ? "Replace" : "Upload brief"}
            </Button>
            {file && (
              <button
                type="button"
                className="icon-btn"
                aria-label="Remove PDF"
                title="Remove PDF. The text below stays."
                onClick={() => {
                  onFile(null);
                  setError("");
                }}
              >
                <Icon name="X" size={16} />
              </button>
            )}
          </div>
        )}
        <Input
          ref={input}
          type="file"
          accept="application/pdf,.pdf"
          aria-label="Brief PDF"
          hidden
          onChange={(event) => {
            upload(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
      {error && (
        <p className="form-error" role="alert">
          <Icon name="AlertCircle" size={16} />
          {error}
        </p>
      )}
      {file && !reading && (
        <div className="brief-upload-note">
          <Icon name={file.text === "none" ? "AlertCircle" : "Eye"} size={15} />
          <p>
            {file.text === "none" ? (
              <>
                We found no readable text in this PDF, so it may be a scan. The
                file is attached; add the key points below.
              </>
            ) : (
              <>
                <strong>Creators will see the text below, not the PDF.</strong>{" "}
                Remove budgets and internal notes before you continue.
                {file.text === "shortened" &&
                  " The PDF was long, so only the first part was added."}
              </>
            )}
            {file.replaced !== undefined && (
              <>
                {" "}
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    onBrief(file.replaced!);
                    onFile({ ...file, replaced: undefined });
                  }}
                >
                  Restore my previous text
                </button>
              </>
            )}
          </p>
        </div>
      )}
    </section>
  );
}
