import type { Metadata, Viewport } from "next";
import "./globals.css";
import { WebMcpProvider } from "@/components/WebMcpProvider";

export const viewport: Viewport = {
  themeColor: "#f97316",
  width: "device-width",
  initialScale: 1,
};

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
    images: [
      {
        url: "/icon-512.png",
        width: 512,
        height: 512,
        alt: "deal8.in logo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "deal8.in — Verified Daily Deals & Price Drops",
    description:
      "Handpicked Indian e-commerce deals across Amazon, Flipkart, Myntra, Ajio & Nykaa.",
    images: ["/icon-512.png"],
  },
  other: {
    "p:domain_verify": "dc68ca59265dc88ba3aa0d81d79fc33a",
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
        <script
          type="text/javascript"
          dangerouslySetInnerHTML={{
            __html: `
      var cId = '346958';

      (function(d, t) {
        var s = document.createElement('script');
        s.type = 'text/javascript';
        s.async = true;
        s.src = (document.location.protocol == 'https:' ? 'https://cdn0.cuelinks.com/js/' : 'http://cdn0.cuelinks.com/js/')  + 'cuelinksv2.js';
        document.getElementsByTagName('body')[0].appendChild(s);
      }());
`,
          }}
        />
      </body>
    </html>
  );
}
