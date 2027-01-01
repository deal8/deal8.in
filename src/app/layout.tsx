import type { Metadata } from "next";
import "./globals.css";
import { WebMcpProvider } from "@/components/WebMcpProvider";

export const metadata: Metadata = {
  metadataBase: new URL("https://deal8.in"),
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "https://deal8.in/feed.xml",
    },
  },
  title: {
    default: "deal8.in — Verified Daily Deals, Price Drops & Curated Finds",
    template: "%s",
  },
  description:
    "Discover verified daily deals, 30-day price history checks, and curated product picks across Amazon, Flipkart, Myntra, Ajio, and Nykaa.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://deal8.in",
    siteName: "deal8.in",
    title: "deal8.in — Verified Daily Deals & Price Drops",
    description:
      "Handpicked Indian e-commerce deals with 30-day price history and multi-store comparison.",
  },
  twitter: {
    card: "summary_large_image",
    title: "deal8.in — Verified Daily Deals & Price Drops",
    description:
      "Handpicked Indian e-commerce deals across Amazon, Flipkart, Myntra, Ajio & Nykaa.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <WebMcpProvider />
        {children}
      </body>
    </html>
  );
}
