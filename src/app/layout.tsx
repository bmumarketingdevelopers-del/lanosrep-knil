import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "the promise-links — a little home for all your links",
  description: "Gather your links, your work, and your favorite places in one personal page.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
