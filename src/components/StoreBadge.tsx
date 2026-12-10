import { StoreName } from "@/lib/types";

const STORE_STYLES: Record<StoreName, string> = {
  Amazon: "bg-amber-100 text-amber-900 border-amber-200",
  Flipkart: "bg-blue-100 text-blue-900 border-blue-200",
  Myntra: "bg-pink-100 text-pink-900 border-pink-200",
  Ajio: "bg-slate-800 text-white border-slate-700",
  Nykaa: "bg-rose-100 text-rose-900 border-rose-200",
  D2C: "bg-emerald-100 text-emerald-900 border-emerald-200",
};

export function StoreBadge({ store }: { store: StoreName }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
        STORE_STYLES[store] || "bg-slate-100 text-slate-800 border-slate-200"
      }`}
    >
      {store}
    </span>
  );
}
