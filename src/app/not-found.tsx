import Link from "next/link";
import { SearchX, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 bg-slate-50">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-slate-500">
          <SearchX className="h-7 w-7" />
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
          Page or Deal Not Found
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          This deal may have expired or the link might be broken. Check out
          today&apos;s verified drops instead.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600 shadow-xs"
        >
          <Home className="h-4 w-4" />
          Browse Live Deals
        </Link>
      </div>
    </div>
  );
}
