import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import { formatINR } from "@/lib/affiliate";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { DealDetailClient } from "@/components/DealDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const db = readDb();
  const deal = db.deals.find((d) => d.slug === slug);

  if (!deal) {
    return { title: "Deal Not Found — deal8.in" };
  }

  const title = `${deal.title} at ${formatINR(deal.dealPrice)} (${deal.discountPercent}% Off) — deal8.in`;
  const description =
    deal.description ||
    `Grab ${deal.title} on ${deal.primaryStore} for ${formatINR(deal.dealPrice)} (MRP ${formatINR(deal.originalPrice)}).`;

  return {
    title,
    description,
    alternates: {
      canonical: `/deal/${deal.slug}`,
    },
    openGraph: {
      title,
      description,
      images: deal.imageUrl ? [{ url: deal.imageUrl }] : undefined,
      type: "website",
    },
  };
}

export default async function DealDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = readDb();
  const deal = db.deals.find((d) => d.slug === slug);

  if (!deal) {
    notFound();
  }

  const relatedDeals = db.deals
    .filter(
      (d) =>
        d.id !== deal.id &&
        d.status === "active" &&
        (d.category === deal.category || d.primaryStore === deal.primaryStore)
    )
    .slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: deal.title,
    image: deal.imageUrl,
    description: deal.description,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: deal.dealPrice,
      availability:
        deal.status === "active"
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      url: `https://deal8.in/deal/${deal.slug}`,
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar telegramUrl={db.settings.telegramChannelUrl} />
      <DealDetailClient deal={deal} relatedDeals={relatedDeals} />
      <Footer />
    </div>
  );
}
