import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { LOCAL_DIR, storageMode } from "@/lib/store";
import { UPLOADS, type UploadKind } from "@/lib/uploads";

const signedOut = () => NextResponse.json({ error: "You've been signed out." }, { status: 401 });

// With Vercel Blob, the browser sends the file straight to the store, so large
// recordings aren't held back by the 4.5 MB limit on requests to the server.
// This route only checks who is asking and signs the upload.
export async function POST(request: Request) {
  if (!(await isAdmin())) return signedOut();
  try {
    const result = await handleUpload({
      request,
      body: (await request.json()) as HandleUploadBody,
      onBeforeGenerateToken: async (pathname) => {
        const kind = (Object.keys(UPLOADS) as UploadKind[]).find((k) => pathname.startsWith(`${k}/`));
        if (!kind) throw new Error("Unexpected upload.");
        return {
          allowedContentTypes: [...UPLOADS[kind].types],
          maximumSizeInBytes: UPLOADS[kind].maxBytes,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 400 });
  }
}

// On your own computer, files go into the .data folder instead.
export async function PUT(request: Request) {
  if (!(await isAdmin())) return signedOut();
  if (storageMode() !== "local") return NextResponse.json({ error: "Not available here." }, { status: 404 });
  const ext = path.extname(new URL(request.url).searchParams.get("name") ?? "").toLowerCase();
  if (![...UPLOADS.audio.extensions, ...UPLOADS.banner.extensions].includes(ext)) {
    return NextResponse.json({ error: "That file type isn't supported." }, { status: 400 });
  }
  const name = `${randomUUID()}${ext}`;
  await fs.mkdir(path.join(LOCAL_DIR, "uploads"), { recursive: true });
  await fs.writeFile(path.join(LOCAL_DIR, "uploads", name), Buffer.from(await request.arrayBuffer()));
  return NextResponse.json({ url: `/api/local-media/${name}` });
}
