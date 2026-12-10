import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            About deal8.in
          </h1>
          <p className="text-slate-600 leading-relaxed">
            <strong>deal8.in</strong> is an independent Indian deals discovery
            and curated shopping hub. Our mission is simple: help shoppers find
            genuine price drops, verified discounts, and value-for-money
            products across trusted stores like Amazon, Flipkart, Myntra, Ajio,
            Nykaa, and leading D2C brands without wasting hours comparing tabs.
          </p>
          <p className="text-slate-600 leading-relaxed">
            Every deal listed on deal8.in is curated for real savings rather
            than inflated MRP gimmicks. Whenever possible, we also provide
            secondary store links so you can compare live availability and
            checkout at the best price.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
