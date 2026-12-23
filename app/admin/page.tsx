import type { Metadata } from "next";
import { Editor } from "@/components/admin/Editor";
import { Login } from "@/components/admin/Login";
import { isAdmin, passwordIsSet } from "@/lib/auth";
import { readContent, storageMode } from "@/lib/store";

export const metadata: Metadata = { title: "Edit your listening room", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdmin())) return <Login configured={passwordIsSet()} />;
  return <Editor initial={await readContent()} storage={storageMode()} />;
}
