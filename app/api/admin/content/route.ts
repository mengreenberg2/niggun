import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { contentSchema, explainIssue } from "@/lib/schema";
import { storageMode, writeContent } from "@/lib/store";

export async function PUT(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "You've been signed out. Sign in again in another tab, then save here." }, { status: 401 });
  }
  if (storageMode() === "none") {
    return NextResponse.json({ error: "No Blob store is connected yet, so nothing can be saved." }, { status: 503 });
  }
  const body = await request.json().catch(() => null);
  const parsed = contentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: explainIssue(parsed.error, body) }, { status: 400 });
  }
  try {
    await writeContent(parsed.data);
  } catch (error) {
    console.error("Save failed:", error);
    return NextResponse.json(
      { error: "Vercel Blob refused the save. Check that the store is Public and its token is current." },
      { status: 502 },
    );
  }
  revalidatePath("/");
  return NextResponse.json({ content: parsed.data });
}
