import "@fontsource-variable/literata/index.css";
import "@fontsource-variable/literata/wght-italic.css";
import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { Providers } from "@/components/layout/Providers";
import { ServiceWorkerRegistration } from "@/components/layout/ServiceWorker";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";

export const metadata: Metadata = {
  title: { default: "MindScope: student well-being and stress awareness", template: "%s | MindScope" },
  description:
    "Check in on your well-being, track your mood, explore what a public student-stress dataset shows, and find coping strategies and support.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7fc" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1530" },
  ],
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  await connection(); // dynamic rendering, so every page gets a fresh CSP nonce (see src/proxy.ts)
  return (
    <html lang="en-IN">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Providers>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
          <ServiceWorkerRegistration />
        </Providers>
      </body>
    </html>
  );
}
