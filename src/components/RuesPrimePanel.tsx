"use client";

import { useEffect, useState } from "react";
import { Bell, Check, Loader2, Save, ShieldAlert, Sparkles } from "lucide-react";
import { NoticeType, RuesPrimeConfig } from "@/lib/types";
import { FESTIVAL_THEME_LIST, FestivalThemeMeta } from "@/lib/festivalThemes";

const INITIAL: RuesPrimeConfig = {
  maintenanceEnabled: false,
  maintenanceMessage: "",
  latestVersion: "1.9",
  forceUpdate: false,
  updateUrl: "",
  updateMessage: "",
  noticeEnabled: false,
  noticeTitle: "Notice",
  noticeMessage: "",
  noticeType: "info",
  noticePopup: false,
  themeMode: "auto",
  telegramUrl: "https://telegram.me/ruesprime",
  whatsappUrl: "https://whatsapp.com/channel/0029VbE97wjGufIpyLVD1a2v",
  firewallEnabled: true,
  crosshairEnabled: true,
  boosterEnabled: true,
  floatingEnabled: true,
  workspaceEnabled: true,
  updatedAt: "",
};

export function RuesPrimePanel() {
  const [config, setConfig] = useState<RuesPrimeConfig>(INITIAL);
  const [activeTheme, setActiveTheme] = useState<FestivalThemeMeta | null>(null);
  const [serverDate, setServerDate] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/rues-prime/config", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d?.config) setConfig({ ...INITIAL, ...d.config });
        if (d?.activeTheme) setActiveTheme(d.activeTheme);
        if (d?.serverDate) setServerDate(d.serverDate);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/rues-prime/config", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data?.error || "Failed to save config.");
      } else {
        setConfig({ ...INITIAL, ...data.config });
        if (data?.activeTheme) setActiveTheme(data.activeTheme);
        if (data?.serverDate) setServerDate(data.serverDate);
        setMessage("Live config saved! Changes apply immediately in Rues Prime.");
      }
    } catch {
      setMessage("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 text-zinc-400">
        <Loader2 className="h-5 w-5 animate-spin mr-2" />
        Loading Rues Prime config...
      </div>
    );
  }

  const toggle = (key: keyof RuesPrimeConfig, label: string, desc: string) => (
    <label className="flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-3 cursor-pointer">
      <div>
        <div className="text-sm font-semibold text-white">{label}</div>
        <div className="text-xs text-zinc-400">{desc}</div>
      </div>
      <input
        type="checkbox"
        checked={Boolean(config[key])}
        onChange={(e) => setConfig({ ...config, [key]: e.target.checked })}
        className="h-4 w-4 accent-amber-400"
      />
    </label>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Rues Prime Live Control</h2>
          <p className="text-xs text-zinc-400">
            API Endpoint:{" "}
            <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-amber-300">
              /api/rues-prime/config
            </code>
            {serverDate ? ` · Server Date (IST): ${serverDate}` : ""}
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-black hover:bg-amber-300 disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Live Config
        </button>
      </div>

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          <Check className="h-4 w-4" />
          {message}
        </div>
      )}

      {/* Auto Festival Theme Engine */}
      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Sparkles className="h-4 w-4 text-amber-400" />
            Festival & Seasonal Theme Engine
          </div>
          {activeTheme && (
            <span
              className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold"
              style={{
                borderColor: `${activeTheme.primaryColor}66`,
                backgroundColor: `${activeTheme.primaryColor}1A`,
                color: activeTheme.primaryColor,
              }}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: activeTheme.primaryColor }}
              />
              Active Now: {activeTheme.name}
            </span>
          )}
        </div>
        <p className="text-xs text-zinc-400">
          In <strong>Auto</strong> mode, the server checks live IST date and automatically
          activates themes for New Year (Dec 30–Jan 2), Christmas (Dec 24–26), Diwali, Holi,
          Halloween, Eid, Republic Day, Independence Day (IN/US), Valentine&apos;s, Easter,
          Thanksgiving, Lunar New Year, St. Patrick&apos;s &amp; Navratri. Device clock is never trusted.
        </p>
        <div>
          <label className="text-xs text-zinc-400">Theme Mode</label>
          <select
            value={config.themeMode || "auto"}
            onChange={(e) => setConfig({ ...config, themeMode: e.target.value })}
            className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
          >
            <option value="auto">Auto (Live Server Festival Calendar — Recommended)</option>
            {FESTIVAL_THEME_LIST.map((t) => (
              <option key={t.id} value={t.id}>
                Force: {t.name} ({t.scheduleLabel})
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 pt-1">
          {FESTIVAL_THEME_LIST.filter((t) => t.id !== "default").map((t) => (
            <div
              key={t.id}
              className="rounded-lg border border-zinc-800/80 bg-zinc-900/50 px-2.5 py-2"
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: t.primaryColor }}
                />
                <span className="text-[11px] font-semibold text-white truncate">
                  {t.name}
                </span>
              </div>
              <div className="text-[10px] text-zinc-500 mt-0.5 truncate">
                {t.scheduleLabel}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Notice Banner & Popup */}
      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Bell className="h-4 w-4 text-amber-400" />
          Live Notice (Banner / Popup)
        </div>
        {toggle(
          "noticeEnabled",
          "Enable Live Notice",
          "Displays your announcement in Rues Prime immediately"
        )}
        {toggle(
          "noticePopup",
          "Show as Popup Dialog",
          "Opens a dismissible popup once per new notice (banner still stays on Home)"
        )}
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-xs text-zinc-400">Notice Title</label>
            <input
              type="text"
              value={config.noticeTitle}
              onChange={(e) => setConfig({ ...config, noticeTitle: e.target.value })}
              placeholder="Notice title"
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Notice Style</label>
            <select
              value={config.noticeType || "info"}
              onChange={(e) =>
                setConfig({ ...config, noticeType: e.target.value as NoticeType })
              }
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
            >
              <option value="info">Info (Sky Blue)</option>
              <option value="warning">Warning (Amber)</option>
              <option value="promo">Special / Update (Gold)</option>
            </select>
          </div>
        </div>
        <textarea
          value={config.noticeMessage}
          onChange={(e) => setConfig({ ...config, noticeMessage: e.target.value })}
          rows={3}
          placeholder="Write your live notice message here..."
          className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
        />
      </div>

      {/* Maintenance Mode */}
      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <ShieldAlert className="h-4 w-4 text-amber-400" />
          Maintenance Mode
        </div>
        {toggle(
          "maintenanceEnabled",
          "Enable Maintenance Mode",
          "Blocks app access temporarily with your message below"
        )}
        <textarea
          value={config.maintenanceMessage}
          onChange={(e) => setConfig({ ...config, maintenanceMessage: e.target.value })}
          rows={2}
          placeholder="Maintenance message..."
          className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
        />
      </div>

      {/* App Version & Force Update */}
      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
        <div className="text-sm font-bold text-white">Version & Force Update</div>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-xs text-zinc-400">Latest Version (e.g. 1.9, 2.0)</label>
            <input
              type="text"
              value={config.latestVersion}
              onChange={(e) => setConfig({ ...config, latestVersion: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">Update Download URL</label>
            <input
              type="text"
              value={config.updateUrl}
              onChange={(e) => setConfig({ ...config, updateUrl: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>
        <input
          type="text"
          value={config.updateMessage}
          onChange={(e) => setConfig({ ...config, updateMessage: e.target.value })}
          placeholder="What's new in this update..."
          className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
        />
        {toggle(
          "forceUpdate",
          "Force Update",
          "Require users on older versions to update before using the app"
        )}
      </div>

      {/* Community Links */}
      <div className="space-y-3 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
        <div className="text-sm font-bold text-white">Community Links</div>
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="text-xs text-zinc-400">Telegram URL</label>
            <input
              type="text"
              value={config.telegramUrl}
              onChange={(e) => setConfig({ ...config, telegramUrl: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="text-xs text-zinc-400">WhatsApp URL</label>
            <input
              type="text"
              value={config.whatsappUrl}
              onChange={(e) => setConfig({ ...config, whatsappUrl: e.target.value })}
              className="mt-1 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-white"
            />
          </div>
        </div>
      </div>

      {/* Feature Toggles */}
      <div className="space-y-2.5 rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
        <div className="text-sm font-bold text-white mb-2">Remote Feature Toggles</div>
        {toggle("firewallEnabled", "Firewall Shield (VPN)", "Show/hide Firewall Shield in Advance tab")}
        {toggle("crosshairEnabled", "Custom Crosshair", "Show/hide Custom Crosshair in Advance tab")}
        {toggle("boosterEnabled", "Game Booster", "Enable/disable Booster tool")}
        {toggle("floatingEnabled", "Floating Boost Bubble", "Show/hide Floating Assistant toggle")}
        {toggle("workspaceEnabled", "Apply Hack Workspace", "Show/hide File 1 & File 2 workspace row")}
      </div>
    </div>
  );
}
