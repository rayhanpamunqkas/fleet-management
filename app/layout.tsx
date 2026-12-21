import type { Metadata, Viewport } from "next";
import { Exo_2, Outfit } from "next/font/google";
import "./globals.css";

const display = Exo_2({ subsets: ["latin"], variable: "--font-display", weight: ["600", "700", "800"] });
const body = Outfit({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Fuel Monitoring Dashboard",
  description: "Pemantauan bahan bakar dan operasional kendaraan secara real-time.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
