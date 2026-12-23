import type { Metadata } from "next";
import { ListeningRoom } from "@/components/ListeningRoom";
import { FRAME_SCRIPT } from "@/lib/embed";
import { readContent } from "@/lib/store";
import { themeCss } from "@/lib/theme";

// The page is served ready-made and rebuilt the moment you press Save in /admin.
// The daily refresh is only a safety net.
export const revalidate = 86400;

export async function generateMetadata(): Promise<Metadata> {
  const { hero } = await readContent();
  return {
    title: hero.title,
    description: hero.subtitle,
    openGraph: { title: hero.title, description: hero.subtitle, type: "website" },
  };
}

export default async function Page() {
  const content = await readContent();
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: themeCss(content.background) }} />
      <ListeningRoom content={content} />
      <script dangerouslySetInnerHTML={{ __html: FRAME_SCRIPT }} />
    </>
  );
}
