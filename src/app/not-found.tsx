import Link from "next/link";
import { SearchX, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-zinc-400">
        <SearchX className="h-7 w-7" />
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight text-white">
        Page or Deal Not Found
      </h1>
      <p className="mt-2 text-sm text-zinc-400">
        This deal may have expired or the link might be broken. Check out
        today&apos;s verified drops instead.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400"
      >
        <Home className="h-4 w-4" />
        Browse Live Deals
      </Link>
    </div>
  );
}
