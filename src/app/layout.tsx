import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/manrope";
import "@fontsource-variable/newsreader";
import "./themes.css";
import "./globals.css";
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
      <body>{children}</body>
    </html>
  );
}
