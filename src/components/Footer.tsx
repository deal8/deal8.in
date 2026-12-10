import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <img
                src="/logo.svg"
                alt="deal8.in logo"
                className="w-8 h-8 rounded-lg"
              />
              <span className="text-lg font-bold text-white">deal8.in</span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Curated daily deals, verified price drops, and multi-store picks
              across Amazon, Flipkart, Myntra, Ajio, Nykaa, and top D2C brands.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Quick Links
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/" className="hover:text-white transition">
                  Today&apos;s Hot Deals
                </Link>
              </li>
              <li>
                <Link
                  href="/collections/viral-gadgets-999"
                  className="hover:text-white transition"
                >
                  Viral Gadgets Under ₹999
                </Link>
              </li>
              <li>
                <Link
                  href="/collections/fashion-steals"
                  className="hover:text-white transition"
                >
                  Fashion &amp; Sneakers Steals
                </Link>
              </li>
              <li>
                <Link href="/guides" className="hover:text-white transition">
                  Buying Guides
                </Link>
              </li>
              <li>
                <Link href="/store/amazon" className="hover:text-white transition">
                  Amazon Deals
                </Link>
              </li>
              <li>
                <Link href="/store/flipkart" className="hover:text-white transition">
                  Flipkart Deals
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-white transition">
                  About Us
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-3">
              Transparency &amp; Policies
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href="/disclosure"
                  className="hover:text-white transition"
                >
                  Affiliate Disclosure
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            <strong>Affiliate Disclosure:</strong> As an Amazon Associate and
            partner with Flipkart, Myntra, Ajio, and Nykaa networks, deal8.in
            earns from qualifying purchases at no extra cost to you. Prices and
            availability are subject to change.
          </p>
          <p className="shrink-0">
            © {new Date().getFullYear()} deal8.in •{" "}
            <Link href="/admin" className="hover:text-white transition">
              Admin
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
