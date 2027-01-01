"use client";

import { useState } from "react";
import { BellRing, CheckCircle2 } from "lucide-react";

export function AlertSubscribeBox() {
  const [channel, setChannel] = useState<"email" | "whatsapp">("whatsapp");
  const [contact, setContact] = useState("");
  const [category, setCategory] = useState("All Deals");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact, channel, category }),
      });
      if (res.ok) {
        setDone(true);
        setContact("");
      } else {
        const d = await res.json();
        setError(d.error || "Could not subscribe.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-3xl bg-gradient-to-r from-orange-500 to-rose-600 text-white p-6 sm:p-8 shadow-md">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-6 space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-bold">
            <BellRing className="w-3.5 h-3.5" />
            Instant Price-Drop Alerts
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold">
            Never Miss a 60%+ Off Loot Deal
          </h2>
          <p className="text-sm text-white/90">
            Get verified flash deals &amp; price-error alerts directly on
            WhatsApp or Email — zero spam.
          </p>
        </div>

        <div className="lg:col-span-6">
          {done ? (
            <div className="bg-white/15 backdrop-blur rounded-2xl p-4 flex items-center gap-3 text-sm font-semibold">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>
                You&apos;re subscribed! We&apos;ll alert you on top{" "}
                {category} drops.
              </span>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-2xl p-3 text-slate-900 space-y-2.5 shadow-sm"
            >
              <div className="flex flex-wrap gap-2">
                <select
                  value={channel}
                  onChange={(e) =>
                    setChannel(e.target.value as "email" | "whatsapp")
                  }
                  className="text-xs font-bold bg-slate-100 rounded-xl px-3 py-2 outline-none"
                >
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                </select>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="text-xs font-semibold bg-slate-100 rounded-xl px-3 py-2 outline-none flex-1"
                >
                  <option value="All Deals">All Categories</option>
                  <option value="Tech & Gadgets">Tech &amp; Gadgets</option>
                  <option value="Fashion">Fashion &amp; Sneakers</option>
                  <option value="Beauty & Grooming">Beauty &amp; Skincare</option>
                </select>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type={channel === "email" ? "email" : "text"}
                  required
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder={
                    channel === "whatsapp"
                      ? "Enter WhatsApp number (e.g. 9876543210)"
                      : "Enter your email address"
                  }
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 text-base sm:text-sm outline-none focus:border-orange-500"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-orange-600 text-white text-sm font-bold transition shrink-0"
                >
                  {submitting ? "Saving..." : "Alert Me"}
                </button>
              </div>
              {error && (
                <p className="text-xs font-semibold text-rose-600">{error}</p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
