import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function DisclosurePage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Affiliate Disclosure
          </h1>
          <p className="text-slate-600 leading-relaxed">
            <strong>deal8.in</strong> participates in various affiliate
            marketing programs, which means we may earn a small commission on
            qualifying purchases made through our links—at{" "}
            <strong>zero additional cost to you</strong>.
          </p>
          <p className="text-slate-600 leading-relaxed">
            Specifically, as an Amazon Associate, deal8.in earns from qualifying
            purchases. We also partner with affiliate networks and merchant
            programs including Flipkart, Myntra, Ajio, Nykaa, EarnKaro,
            Cuelinks, Admitad, and vCommission.
          </p>
          <p className="text-slate-600 leading-relaxed">
            Product prices, coupon codes, and stock availability are dynamic and
            controlled by the respective merchant websites. Always verify the
            final price on the merchant&apos;s checkout page before completing
            your order.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
