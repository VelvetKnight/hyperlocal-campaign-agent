import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/figtree";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import { CloudSync } from "@/lib/sync";

export const metadata: Metadata = {
  title: "Hattira — the marketing manager for your neighbourhood",
  description:
    "An AI agent that finds new customers within a few kilometres of small restaurants, runs the campaign after a one-tap WhatsApp approval, and proves results in orders.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <CloudSync />
        {children}
      </body>
    </html>
  );
}
