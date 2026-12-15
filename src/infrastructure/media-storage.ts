import { featureFlags } from "@/config/feature-flags";
import { uid } from "@/lib/format";
export const MEDIA_DATABASE = featureFlags.cosnovaPresentation
  ? "dubme-media-cosnova"
  : "dubme-media";
// Files uploaded before the dubme rename stay readable from the previous database.
const LEGACY_MEDIA_DATABASE = "forma-media";
export async function saveFile(file: File) {
  const id = uid();
  await new Promise<void>((resolve, reject) => {
    const r = indexedDB.open(MEDIA_DATABASE, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const db = r.result;
      const tx = db.transaction("files", "readwrite");
      tx.objectStore("files").put(file, id);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
  return id;
}
async function readFile(
  database: string,
  id: string,
): Promise<Blob | undefined> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(database, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onerror = () => reject(r.error);
    r.onsuccess = () => {
      const db = r.result;
      const q = db.transaction("files").objectStore("files").get(id);
      q.onsuccess = () => {
        resolve(q.result);
        db.close();
      };
      q.onerror = () => {
        reject(q.error);
        db.close();
      };
    };
  });
}
export async function getFile(id: string): Promise<Blob | undefined> {
  const current = await readFile(MEDIA_DATABASE, id);
  if (current) return current;
  const databases = (await indexedDB.databases?.()) ?? [];
  return databases.some((d) => d.name === LEGACY_MEDIA_DATABASE)
    ? readFile(LEGACY_MEDIA_DATABASE, id).catch(() => undefined)
    : undefined;
}

export function clearMedia() {
  indexedDB.deleteDatabase(MEDIA_DATABASE);
  if (!featureFlags.cosnovaPresentation)
    indexedDB.deleteDatabase(LEGACY_MEDIA_DATABASE);
}
