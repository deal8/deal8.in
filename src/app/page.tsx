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
    logo: "https://deal8.in/icon-512.png",
    email: db.settings.contactEmail,
    address: {
      "@type": "PostalAddress",
      addressCountry: "IN",
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      email: db.settings.contactEmail,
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
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationSchema).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteSchema).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemListSchema).replace(/</g, "\\u003c"),
        }}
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
