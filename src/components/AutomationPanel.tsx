"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Loader2,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { AutomationRunLog } from "@/lib/types";
import { formatRelativeTime } from "@/lib/affiliate";

interface AutomationResponse {
  status: {
    cuelinksConfigured: boolean;
    telegramBotConfigured: boolean;
    telegramChannelConfigured: boolean;
    telegramAdminChatConfigured: boolean;
    telegramWebhookSecretConfigured: boolean;
    cronSecretConfigured: boolean;
    mysqlConfigured: boolean;
  };
  stats: {
    activeDeals: number;
    expiredDeals: number;
    outOfStockDeals: number;
    totalDeals: number;
    telegramPosted24h: number;
    telegramDailyCap: number;
    telegramMinDiscount: number;
    telegramMinScore: number;
    nicheChannels?: {
      key: string;
      label: string;
      chatId: string;
      posted24h: number;
      cap: number;
    }[];
  };
  logs: AutomationRunLog[];
}

export function AutomationPanel() {
  const [data, setData] = useState<AutomationResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [resettingCap, setResettingCap] = useState(false);
  const [message, setMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const [expireDays, setExpireDays] = useState(7);
  const [removeDays, setRemoveDays] = useState(14);
  const [limit, setLimit] = useState(12);
  const [tgLimit, setTgLimit] = useState(1);

  async function loadStatus() {
    try {
      const res = await fetch("/api/admin/automation", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as AutomationResponse;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch("/api/admin/automation", { cache: "no-store" });
        if (res.ok && !cancelled) {
          const json = (await res.json()) as AutomationResponse;
          setData(json);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleRunAutopilot() {
    setRunning(true);
    setMessage(null);
    try {
      const qs = new URLSearchParams({
        expireDays: String(expireDays),
        removeDays: String(removeDays),
        limit: String(limit),
        tgLimit: String(tgLimit),
      });
      const res = await fetch(`/api/cron/autopilot?${qs.toString()}`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({
          type: "err",
          text: json?.error || "Autopilot failed to run.",
        });
      } else {
        setMessage({
          type: "ok",
          text: `Done! Imported ${json.importedCount} real deals (${json.skippedIncomplete} incomplete skipped), posted ${json.telegramPosted} to Telegram, expired ${json.expiredCount}, removed ${json.removedCount}.`,
        });
        await loadStatus();
      }
    } catch {
      setMessage({
        type: "err",
        text: "Connection timed out while waiting for response — refreshing live status to check what completed.",
      });
      await loadStatus();
    } finally {
      setRunning(false);
    }
  }

  async function handleResetCap() {
    setResettingCap(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/automation", { method: "POST" });
      if (res.ok) {
        setMessage({
          type: "ok",
          text: "Telegram 24h cap reset to 0 / 12 for main & all niche channels! (Duplicate blocker stays active.)",
        });
        await loadStatus();
      } else {
        setMessage({ type: "err", text: "Failed to reset Telegram cap." });
      }
    } finally {
      setResettingCap(false);
    }
  }

  function copyText(key: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1600);
  }

  if (loading && !data) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading automation status...
      </div>
    );
  }

  const s = data?.status;
  const st = data?.stats;
  const logs = data?.logs || [];
  const lastRun = logs[0] || null;

  const checks = [
    { label: "Cuelinks API Key", ok: Boolean(s?.cuelinksConfigured) },
    { label: "Telegram Bot Token", ok: Boolean(s?.telegramBotConfigured) },
    { label: "Telegram Channel ID", ok: Boolean(s?.telegramChannelConfigured) },
    { label: "Telegram Admin Chat ID", ok: Boolean(s?.telegramAdminChatConfigured) },
    { label: "Webhook Secret", ok: Boolean(s?.telegramWebhookSecretConfigured) },
    { label: "Cron Secret", ok: Boolean(s?.cronSecretConfigured) },
  ];

  const cronUrl = "https://deal8.in/api/cron/autopilot?secret=<YOUR_CRON_SECRET>";
  const webhookUrl = "https://deal8.in/api/telegram/webhook";

  return (
    <div className="space-y-6">
      {/* Header KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-emerald-600" />
            Active Deals
          </div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">
            {st?.activeDeals ?? 0}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {st?.expiredDeals ?? 0} expired • {st?.outOfStockDeals ?? 0} OOS
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
              <Send className="w-3.5 h-3.5 text-sky-600" />
              Telegram (24h Cap)
            </div>
            <button
              type="button"
              disabled={resettingCap}
              onClick={handleResetCap}
              className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 hover:bg-orange-100 hover:text-orange-700 text-slate-600 disabled:opacity-50 transition"
            >
              {resettingCap ? "..." : "Reset Cap"}
            </button>
          </div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">
            {st?.telegramPosted24h ?? 0}
            <span className="text-sm font-semibold text-slate-400">
              {" "}
              / {st?.telegramDailyCap ?? 12}
            </span>
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Only ≥{st?.telegramMinDiscount ?? 50}% off or score ≥{st?.telegramMinScore ?? 78}
          </div>
          {st?.nicheChannels && st.nicheChannels.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {st.nicheChannels.map((ch) => (
                <span
                  key={ch.key}
                  className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-100"
                >
                  {ch.label}: {ch.posted24h}/{ch.cap}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-orange-500" />
            Last Autopilot Run
          </div>
          <div className="mt-1 text-lg font-extrabold text-slate-900 truncate">
            {lastRun ? formatRelativeTime(lastRun.timestamp) : "Never"}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {lastRun
              ? `+${lastRun.importedCount} deals • ${lastRun.telegramPosted} TG`
              : "Click Run Now to test"}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-indigo-600" />
            Storage Mode
          </div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">
            {s?.mysqlConfigured ? "MySQL" : "JSON"}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            {s?.mysqlConfigured ? "High-scale DB active" : "Dual-mode fallback"}
          </div>
        </div>
      </div>

      {/* Live Controls & Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Bot className="w-4 h-4 text-orange-600" />
                Auto-Pilot Controls
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Fetches real Cuelinks deals, skips incomplete ones, posts only
                high-quality deals to Telegram, and auto-cleans expired deals.
              </p>
            </div>
            <button
              type="button"
              onClick={loadStatus}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                Expire After (Days)
              </span>
              <input
                type="number"
                min={1}
                max={90}
                value={expireDays}
                onChange={(e) => setExpireDays(Number(e.target.value) || 7)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 outline-none focus:border-orange-400"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                Remove After (Days)
              </span>
              <input
                type="number"
                min={1}
                max={180}
                value={removeDays}
                onChange={(e) => setRemoveDays(Number(e.target.value) || 14)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 outline-none focus:border-orange-400"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                Max Import / Run
              </span>
              <input
                type="number"
                min={0}
                max={15}
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value) || 0)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 outline-none focus:border-orange-400"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                Max TG Posts / Run
              </span>
              <input
                type="number"
                min={0}
                max={5}
                value={tgLimit}
                onChange={(e) => setTgLimit(Number(e.target.value) || 0)}
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 outline-none focus:border-orange-400"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={running}
              onClick={handleRunAutopilot}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-orange-600 disabled:opacity-60 text-white text-sm font-bold transition shadow-xs"
            >
              {running ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Running
                  Autopilot...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" /> Run Autopilot Now
                </>
              )}
            </button>
            <span className="text-xs text-slate-500">
              Safe to test — duplicates &amp; fake prices are blocked.
            </span>
          </div>

          {message && (
            <div
              className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
                message.type === "ok"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              {message.text}
            </div>
          )}

          {/* Setup URLs */}
          <div className="pt-3 border-t border-slate-100 space-y-2">
            <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Cron-Job.org URL (Every 2 hrs — scans 3 rotating Cuelinks pages)
                </div>
                <div className="text-xs font-mono text-slate-800 truncate">
                  {cronUrl}
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyText("cron", cronUrl)}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {copied === "cron" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Telegram Forwarder Webhook URL
                </div>
                <div className="text-xs font-mono text-slate-800 truncate">
                  {webhookUrl}
                </div>
              </div>
              <button
                type="button"
                onClick={() => copyText("wh", webhookUrl)}
                className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {copied === "wh" ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Readiness Checklist */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Live Environment Status
          </h2>
          <p className="text-xs text-slate-500">
            Boolean check only (secret values are never exposed here).
          </p>
          <div className="space-y-2 pt-1">
            {checks.map((c) => (
              <div
                key={c.label}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs font-semibold"
              >
                <span className="text-slate-700">{c.label}</span>
                {c.ok ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                    <XCircle className="w-3.5 h-3.5" /> Missing
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Run Activity Log */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-slate-500 hidden" />
              Recent Automation Activity
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Shows the last 20 manual or scheduled Autopilot runs.
            </p>
          </div>
        </div>

        {logs.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No Autopilot runs recorded yet. Click{" "}
            <strong className="text-slate-800">Run Autopilot Now</strong> above
            to see live results!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3 font-bold">Time</th>
                  <th className="px-4 py-3 font-bold">Trigger</th>
                  <th className="px-4 py-3 font-bold">Cuelinks</th>
                  <th className="px-4 py-3 font-bold">Imported</th>
                  <th className="px-4 py-3 font-bold">Skipped</th>
                  <th className="px-4 py-3 font-bold">TG Posted</th>
                  <th className="px-4 py-3 font-bold">Expired</th>
                  <th className="px-4 py-3 font-bold">Removed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap">
                      {formatRelativeTime(log.timestamp)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          log.trigger === "cron"
                            ? "bg-sky-50 text-sky-700 border border-sky-200"
                            : "bg-orange-50 text-orange-700 border border-orange-200"
                        }`}
                      >
                        {log.trigger}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">
                      {log.cuelinksStatus}
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-700">
                      +{log.importedCount}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {log.skippedIncomplete}
                    </td>
                    <td className="px-4 py-3 font-bold text-sky-700">
                      {log.telegramPosted}
                    </td>
                    <td className="px-4 py-3 text-amber-700">
                      {log.expiredCount}
                    </td>
                    <td className="px-4 py-3 text-rose-700">
                      {log.removedCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
