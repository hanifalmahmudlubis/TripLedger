import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TripLedger", template: "%s | TripLedger" },
  description: "Rencanakan perjalanan bersama dan biarkan TripLedger menghitung siapa harus membayar siapa.",
};
export const viewport: Viewport = { themeColor: "#0b4f8a" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
