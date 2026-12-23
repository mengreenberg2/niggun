import { promises as fs } from "node:fs";
import path from "node:path";
import { LOCAL_DIR, storageMode } from "@/lib/store";

const TYPES: Record<string, string> = {
  ".mp3": "audio/mpeg", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".webp": "image/webp", ".avif": "image/avif", ".gif": "image/gif",
};

// Serves files uploaded while running on your own computer. Never used on Vercel.
export async function GET(request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const type = TYPES[path.extname(name)];
  if (storageMode() !== "local" || !type || !/^[a-f0-9-]{36}\.[a-z0-9]+$/.test(name)) {
    return new Response("Not found", { status: 404 });
  }
  let file: Buffer;
  try {
    file = await fs.readFile(path.join(LOCAL_DIR, "uploads", name));
  } catch {
    return new Response("Not found", { status: 404 });
  }
  const headers: Record<string, string> = { "Content-Type": type, "Accept-Ranges": "bytes" };
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "");
  if (!range) return new Response(new Uint8Array(file), { headers });
  const start = Number(range[1]);
  const end = Math.min(range[2] ? Number(range[2]) : file.length - 1, file.length - 1);
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${file.length}` } });
  headers["Content-Range"] = `bytes ${start}-${end}/${file.length}`;
  return new Response(new Uint8Array(file.subarray(start, end + 1)), { status: 206, headers });
}
