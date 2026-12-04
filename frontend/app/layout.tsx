import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Physio Coach",
  description: "Live exercise analysis and workout history",
  manifest: "/manifest.webmanifest",
  icons: { apple: "/app-192.png" },
};

export const viewport: Viewport = { themeColor: "#f5f6f1", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
