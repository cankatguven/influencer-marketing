"use client";
import { getFile } from "@/infrastructure/media-storage";
import { useEffect,useState } from "react";

/** Own the blob URL lifecycle; the same upload can be viewed in either portal. */
export function useMediaPreview(fileId?: string) {
  const [media, setMedia] = useState<{ url: string; type: string } | null>(
    null,
  );
  useEffect(() => {
    let url = "";
    let alive = true;
    setMedia(null);
    if (fileId)
      getFile(fileId)
        .then((file) => {
          if (file && alive) {
            url = URL.createObjectURL(file);
            setMedia({ url, type: file.type });
          }
        })
        .catch(() => {});
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [fileId]);
  return media;
}
