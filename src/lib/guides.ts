import { CategoryName, Deal } from "./types";

export interface BuyingGuide {
  slug: string;
  title: string;
  subtitle: string;
  intro: string;
  category?: CategoryName;
  maxPrice?: number;
  keywords: string[];
  tips: string[];
}

export const BUYING_GUIDES: BuyingGuide[] = [
  {
    slug: "best-earbuds-under-1500",
    title: "Best ANC & Bass Earbuds Under ₹1,500 in India",
    subtitle:
      "Handpicked wireless earbuds with active noise cancellation, clear mic calls, and long battery life.",
    intro:
      "Finding genuinely good TWS earbuds under ₹1,500 means avoiding inflated MRPs and focusing on real driver quality, USB-C fast charging, and reliable warranty support.",
    category: "Audio",
    maxPrice: 1800,
    keywords: ["earbud", "anc", "tws", "audio", "headphone"],
    tips: [
      "Look for at least 30+ hours total playtime with USB-C fast charging.",
      "Active Noise Cancellation (32dB–42dB) makes a big difference in metro/commute.",
      "Compare Amazon and Flipkart prices—bank offers often drop prices by ₹200–₹300.",
    ],
  },
  {
    slug: "wfh-desk-setup-under-2000",
    title: "Best WFH & Coding Desk Upgrades Under ₹2,000",
    subtitle:
      "GaN chargers, anti-glare monitor light bars, and compact productivity gear.",
    intro:
      "You don't need ₹20,000 to upgrade your study or WFH desk. These practical picks improve comfort, reduce cable clutter, and protect your eyes during late-night work.",
    category: "Tech & Gadgets",
    maxPrice: 2500,
    keywords: ["charger", "gan", "monitor", "light", "desk", "wfh"],
    tips: [
      "A 65W GaN charger replaces both your laptop brick and phone charger.",
      "Asymmetric monitor light bars illuminate your desk with zero screen glare.",
    ],
  },
  {
    slug: "budget-sneakers-and-fashion-steals",
    title: "Best Everyday Sneakers & Men's Fashion Under ₹2,000",
    subtitle:
      "Verified Myntra, Ajio, and Flipkart drops on PUMA, Snitch, and daily essentials.",
    intro:
      "Fashion commissions and discounts fluctuate fast on Myntra and Ajio. We track verified price drops and stackable coupon codes so you never pay full retail.",
    category: "Fashion",
    maxPrice: 2500,
    keywords: ["sneaker", "puma", "shirt", "snitch", "fashion"],
    tips: [
      "Always check both Myntra and Ajio—coupon codes often make one ₹200–₹400 cheaper.",
      "Check seller ratings and return window before ordering footwear.",
    ],
  },
];

export function matchDealsForGuide(guide: BuyingGuide, deals: Deal[]): Deal[] {
  return deals.filter((d) => {
    if (d.status !== "active") return false;
    if (guide.maxPrice && d.dealPrice > guide.maxPrice) return false;
    if (guide.category && d.category === guide.category) return true;
    const hay = `${d.title} ${d.description} ${d.collections.join(" ")}`.toLowerCase();
    return guide.keywords.some((k) => hay.includes(k));
  });
}
