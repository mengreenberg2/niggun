import type { Metadata } from "next";
import { ListeningRoom } from "@/components/ListeningRoom";
import { FRAME_SCRIPT } from "@/lib/embed";
import { readContent } from "@/lib/store";
import { offersDark, pageCss, THEME_SCRIPT } from "@/lib/theme";
import { ThemeButton } from "@/components/ThemeButton";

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
  const dark = offersDark(content.background, content.darkMode);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: pageCss(content.background, content.darkMode) }} />
      {dark && <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />}
      <ListeningRoom content={content} />
      {dark && <ThemeButton />}
      <script dangerouslySetInnerHTML={{ __html: FRAME_SCRIPT }} />
    </>
  );
}
