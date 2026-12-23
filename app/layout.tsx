import type { Metadata, Viewport } from "next";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource-variable/inter/wght.css";
import "./globals.css";

export const metadata: Metadata = { title: "Every Soul Has a Song" };
export const viewport: Viewport = { themeColor: "#F7F4EF" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
