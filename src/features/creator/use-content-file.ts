"use client";
import { useEffect, useState } from "react";
import { useMediaPreview } from "@/hooks/use-media-preview";
import type { ContentFile } from "./creator-feedback";

/** Size and length of the attached file, read in this browser. */
export function useContentFile(fileId?: string) {
  const media = useMediaPreview(fileId);
  const [found, setFound] = useState<{ url: string; file: ContentFile } | null>(null);
  const url = media?.url;
  const video = media?.type.startsWith("video");
  useEffect(() => {
    if (!url) return;
    let active = true;
    const done = (file: ContentFile) => active && file.width > 0 && file.height > 0 && setFound({ url, file });
    if (video) {
      const element = document.createElement("video");
      element.preload = "metadata";
      element.onloadedmetadata = () =>
        done({
          kind: "video",
          width: element.videoWidth,
          height: element.videoHeight,
          seconds: Number.isFinite(element.duration) ? element.duration : undefined,
        });
      element.src = url;
    } else {
      const element = new Image();
      element.onload = () => done({ kind: "image", width: element.naturalWidth, height: element.naturalHeight });
      element.src = url;
    }
    return () => {
      active = false;
    };
  }, [url, video]);
  return found && found.url === url ? found.file : null;
}
