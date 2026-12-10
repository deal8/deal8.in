import { readDb } from "@/lib/db";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const dynamic = "force-dynamic";

export default function ContactPage() {
  const db = readDb();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar telegramUrl={db.settings.telegramChannelUrl} />
      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 space-y-4">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Contact Us
          </h1>
          <p className="text-slate-600 leading-relaxed">
            Have a question, brand partnership inquiry, or want to report a
            broken or expired deal? Reach out to our team:
          </p>
          <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 space-y-2 text-sm">
            <p>
              <strong>Email:</strong>{" "}
              <a
                href={`mailto:${db.settings.contactEmail}`}
                className="text-orange-600 font-semibold hover:underline"
              >
                {db.settings.contactEmail}
              </a>
            </p>
            <p>
              <strong>Telegram Channel:</strong>{" "}
              <a
                href={db.settings.telegramChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-600 font-semibold hover:underline"
              >
                {db.settings.telegramChannelUrl}
              </a>
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
