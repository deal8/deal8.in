import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Privacy Policy
          </h1>
          <p className="text-slate-600 leading-relaxed">
            At <strong>deal8.in</strong>, we respect your privacy. We do not
            sell or rent your personal information to third parties.
          </p>
          <h2 className="text-lg font-bold text-slate-900 pt-2">
            Outbound Links &amp; Click Tracking
          </h2>
          <p className="text-slate-600 leading-relaxed">
            When you click a deal link on deal8.in, we log an anonymous click
            event (product, store, timestamp) to measure which deals are useful
            and then redirect you to the merchant website. Merchants and
            affiliate networks may place cookies on your browser to attribute
            qualifying purchases.
          </p>
          <h2 className="text-lg font-bold text-slate-900 pt-2">
            Third-Party Websites
          </h2>
          <p className="text-slate-600 leading-relaxed">
            Once you leave deal8.in for Amazon, Flipkart, Myntra, Ajio, Nykaa,
            or any other store, your activity is governed by that
            merchant&apos;s own privacy policy and terms of service.
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
