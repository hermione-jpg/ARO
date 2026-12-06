import type { Metadata, Viewport } from "next";
import "@fontsource-variable/newsreader/opsz.css";
import "@fontsource-variable/newsreader/opsz-italic.css";
import "@fontsource-variable/instrument-sans/index.css";
import "@fontsource/tiro-devanagari-hindi/index.css";
import "./globals.css";
import { AroProvider } from "@/lib/store";
import { AppShell } from "@/components/shell/AppShell";

export const metadata: Metadata = {
  title: { default: "ARO", template: "%s · ARO" },
  description: "Understand yourself. Understand your idea. Find your way forward.",
};

export const viewport: Viewport = {
  themeColor: "#EDE4D1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <AroProvider>
          <AppShell>{children}</AppShell>
        </AroProvider>
      </body>
    </html>
  );
}
