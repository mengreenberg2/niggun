import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { del, list, put } from "@vercel/blob";
import { addClosing } from "./closing";
import { contentSchema, type SiteContent } from "./schema";
import { seed } from "./seed";

/**
 * Where content is kept:
 *  blob  - Vercel Blob, whenever BLOB_READ_WRITE_TOKEN is set
 *  local - a .data folder, for running on your own computer
 *  none  - on Vercel with no Blob store connected yet (the page still shows the starting content)
 */
export type StorageMode = "blob" | "local" | "none";

export function storageMode(): StorageMode {
  if (process.env.BLOB_READ_WRITE_TOKEN) return "blob";
  return process.env.VERCEL ? "none" : "local";
}

const PREFIX = "site-content/";
const KEEP = 20;
export const LOCAL_DIR = path.join(process.cwd(), ".data");
const LOCAL_FILE = path.join(LOCAL_DIR, "site.json");

// Every save is a new file, because Blob can keep serving an old copy of an overwritten one.
// The newest name wins, and the last few saves stay in the store as backups.
async function savedVersions() {
  const { blobs } = await list({ prefix: PREFIX, limit: 1000 });
  return blobs.sort((a, b) => b.pathname.localeCompare(a.pathname));
}

export async function readContent(): Promise<SiteContent> {
  const mode = storageMode();
  if (mode === "none") return seed;

  let raw: unknown;
  if (mode === "blob") {
    const [latest] = await savedVersions();
    if (!latest) return seed;
    const res = await fetch(latest.url, { cache: "force-cache" });
    if (!res.ok) throw new Error(`Saved content could not be read from Vercel Blob (${res.status}).`);
    raw = await res.json();
  } else {
    try {
      raw = JSON.parse(await fs.readFile(LOCAL_FILE, "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return seed;
      throw error;
    }
  }
  return contentSchema.parse(addClosing(raw));
}

export async function writeContent(content: SiteContent): Promise<void> {
  const body = JSON.stringify(content, null, 2);
  if (storageMode() === "local") {
    await fs.mkdir(LOCAL_DIR, { recursive: true });
    await fs.writeFile(LOCAL_FILE, body);
    return;
  }
  await put(`${PREFIX}${new Date().toISOString().replace(/[:.]/g, "-")}.json`, body, {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: true,
  });
  try {
    const old = (await savedVersions()).slice(KEEP);
    if (old.length) await del(old.map((b) => b.url));
  } catch (error) {
    console.error("Old saved versions could not be tidied up:", error);
  }
}
