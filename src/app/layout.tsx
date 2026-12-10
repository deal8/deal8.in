import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "deal8.in — Verified Daily Deals, Price Drops & Curated Finds",
  description:
    "Discover verified daily deals, flash sales, and curated product picks across Amazon, Flipkart, Myntra, Ajio, and Nykaa.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
