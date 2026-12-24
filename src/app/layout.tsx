import type { Metadata, Viewport } from "next";
import { Jost } from "next/font/google";
import "./globals.css";

const jost = Jost({ subsets: ["latin"], variable: "--font-jost", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Halvane: clothing for women and men", template: "%s | Halvane" },
  description: "Shop dresses, denim, tailoring, shirts, knitwear and shoes from Halvane. Clean lines and good cloth for women and men, with free returns.",
  applicationName: "Halvane",
  openGraph: { siteName: "Halvane", type: "website", locale: "en_US" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jost.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
