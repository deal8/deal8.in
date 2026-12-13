import { readDb } from "@/lib/db";
import { queryDealsFeed } from "@/lib/feed";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = readDb();
  const feed = queryDealsFeed(db.deals, { page: 1, limit: 12 });

  const sameAs = [
    db.settings.telegramChannelUrl,
    db.settings.whatsappChannelUrl,
    "https://github.com/deal8/deal8.in",
  ].filter((u) => Boolean(u && /^https?:\/\//i.test(u)));

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "deal8.in",
    url: "https://deal8.in",
    logo: "https://deal8.in/logo.svg",
    email: db.settings.contactEmail,
    telephone: "+91-9810000000",
    address: {
      "@type": "PostalAddress",
      addressLocality: "New Delhi",
      addressRegion: "DL",
      addressCountry: "IN",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: db.settings.contactEmail,
      telephone: "+91-9810000000",
      areaServed: "IN",
      availableLanguage: ["English", "Hindi"],
    },
    sameAs,
  };

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "deal8.in",
    url: "https://deal8.in",
    potentialAction: {
      "@type": "SearchAction",
      target: "https://deal8.in/?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };

  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Today's Verified Deals on deal8.in",
    itemListElement: feed.deals.slice(0, 8).map((deal, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      item: {
        "@type": "Product",
        name: deal.title,
        url: `https://deal8.in/deal/${deal.slug}`,
        image: deal.imageUrl,
        offers: {
          "@type": "Offer",
          priceCurrency: "INR",
          price: deal.dealPrice,
          availability: "https://schema.org/InStock",
        },
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }}
      />
      <HomeClient
        initialDeals={feed.deals}
        initialTotal={feed.total}
        initialHasMore={feed.hasMore}
        collections={db.collections}
        telegramUrl={db.settings.telegramChannelUrl}
      />
    </>
  );
}
