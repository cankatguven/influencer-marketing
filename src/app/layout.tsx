import { workspaceThemeCSS } from "@/design-system/themes";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "@fontsource-variable/newsreader";
import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
export const metadata: Metadata = {
  title: "Forma — A better kind of influence",
  description:
    "Your creators, campaigns and next big idea. One thoughtfully connected workspace.",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <style id="workspace-themes">{workspaceThemeCSS}</style>
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
