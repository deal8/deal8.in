"use client";

import { useState } from "react";
import { Boxes, PlusCircle, Sparkles } from "lucide-react";
import { RuesPrimePanel } from "./RuesPrimePanel";

type OtherAppId = "rues-prime";

export function OthersPanel() {
  const [selected, setSelected] = useState<OtherAppId>("rues-prime");

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Boxes className="w-5 h-5 text-orange-600" />
              Others — Apps &amp; Services Hub
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage your separate apps, configs, and future projects cleanly in
              one place.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setSelected("rues-prime")}
            className={`text-left rounded-2xl border p-4 transition ${
              selected === "rues-prime"
                ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                : "bg-slate-50 text-slate-800 border-slate-200 hover:border-orange-300"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-bold text-sm">
                <Sparkles
                  className={`w-4 h-4 ${
                    selected === "rues-prime"
                      ? "text-orange-400"
                      : "text-orange-600"
                  }`}
                />
                Rues Prime
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  selected === "rues-prime"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-emerald-100 text-emerald-700"
                }`}
              >
                Active
              </span>
            </div>
            <p
              className={`text-xs mt-1.5 ${
                selected === "rues-prime" ? "text-slate-300" : "text-slate-500"
              }`}
            >
              App config, notices, maintenance mode, festival themes &amp; live
              user heartbeat.
            </p>
          </button>

          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 flex flex-col justify-center">
            <div className="flex items-center gap-1.5 font-bold text-sm text-slate-500">
              <PlusCircle className="w-4 h-4" />
              Future Project Slot
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Ready for your next app, bot, or micro-service whenever you want
              to add it here.
            </p>
          </div>
        </div>
      </div>

      {selected === "rues-prime" && <RuesPrimePanel />}
    </div>
  );
}
