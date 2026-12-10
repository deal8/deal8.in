"use client";

import { Deal } from "@/lib/types";
import { formatINR } from "@/lib/affiliate";
import { analyzePriceHistory } from "@/lib/priceHistory";
import { ShieldCheck, TrendingDown } from "lucide-react";

export function PriceHistoryChart({ deal }: { deal: Deal }) {
  const analysis = analyzePriceHistory(deal);
  const { points, lowest, highest, average, verdict, verdictColor, savingsVsAvg } =
    analysis;

  const width = 420;
  const height = 110;
  const padX = 12;
  const padY = 14;
  const range = Math.max(1, highest - lowest);

  const coords = points.map((p, i) => {
    const x =
      padX + (i / Math.max(1, points.length - 1)) * (width - padX * 2);
    const y =
      height - padY - ((p.price - lowest) / range) * (height - padY * 2);
    return { x, y, ...p };
  });

  const polyline = coords.map((c) => `${c.x},${c.y}`).join(" ");
  const areaPath = `M ${coords[0].x},${height - padY} L ${coords
    .map((c) => `${c.x},${c.y}`)
    .join(" L ")} L ${coords[coords.length - 1].x},${height - padY} Z`;

  return (
    <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingDown className="w-4 h-4 text-emerald-600" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
            30-Day Price History &amp; Trust Check
          </h2>
        </div>
        <span
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${verdictColor}`}
        >
          <ShieldCheck className="w-3 h-3" />
          {verdict}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-28 overflow-visible"
        role="img"
        aria-label="30-day price history chart"
      >
        <defs>
          <linearGradient id="ph-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#ph-fill)" />
        <polyline
          fill="none"
          stroke="#10b981"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />
        {coords.map((c, idx) => (
          <circle
            key={idx}
            cx={c.x}
            cy={c.y}
            r={idx === coords.length - 1 ? 4.5 : 3}
            fill={idx === coords.length - 1 ? "#f97316" : "#10b981"}
            stroke="#ffffff"
            strokeWidth="1.5"
          />
        ))}
      </svg>

      <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-200/70">
        <div>
          <p className="text-[10px] uppercase text-slate-500 font-semibold">
            Lowest
          </p>
          <p className="text-xs sm:text-sm font-extrabold text-emerald-700">
            {formatINR(lowest)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-slate-500 font-semibold">
            30d Avg
          </p>
          <p className="text-xs sm:text-sm font-extrabold text-slate-800">
            {formatINR(average)}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-slate-500 font-semibold">
            Save vs Avg
          </p>
          <p className="text-xs sm:text-sm font-extrabold text-orange-600">
            {savingsVsAvg > 0 ? formatINR(savingsVsAvg) : "—"}
          </p>
        </div>
      </div>
    </div>
  );
}
