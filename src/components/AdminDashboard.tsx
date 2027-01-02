"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowUpCircle,
  BarChart3,
  BellRing,
  Bot,
  Boxes,
  Check,
  Copy,
  CopyPlus,
  Download,
  ExternalLink,
  Flag,
  FolderKanban,
  Loader2,
  Lock,
  LogOut,
  MessageSquareShare,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Settings as SettingsIcon,
  ShoppingBag,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  CategoryName,
  Collection,
  Deal,
  DealBadge,
  DealReport,
  DealStatus,
  SiteSettings,
  StoreName,
  Subscriber,
} from "@/lib/types";
import {
  calculateDiscount,
  formatINR,
  formatRelativeTime,
  generateSocialCaption,
} from "@/lib/affiliate";
import {
  detectCategoryFromText,
  detectStoreFromUrl,
} from "@/lib/intelligence";
import { buildBookmarkletCode } from "@/lib/bookmarklet";
import { StoreBadge } from "./StoreBadge";
import { AutomationPanel } from "./AutomationPanel";
import { OthersPanel } from "./OthersPanel";

interface AnalyticsData {
  summary: {
    totalDeals: number;
    activeDeals: number;
    expiredDeals: number;
    outOfStockDeals: number;
    totalClicks: number;
    openReportsCount: number;
  };
  storeClicks: Record<string, number>;
  sourceClicks?: Record<string, number>;
  topDeals: Deal[];
  recentClicks: {
    id: string;
    dealId: string;
    dealTitle: string;
    store: string;
    source?: string;
    timestamp: string;
  }[];
  reports: DealReport[];
}

type TabKey =
  | "overview"
  | "deals"
  | "collections"
  | "reports"
  | "subscribers"
  | "automation"
  | "others"
  | "settings";

const STORES: StoreName[] = [
  "Amazon",
  "Flipkart",
  "Myntra",
  "Ajio",
  "Nykaa",
  "D2C",
];
const CATEGORIES: CategoryName[] = [
  "Tech & Gadgets",
  "Audio",
  "Fashion",
  "Home & Kitchen",
  "Beauty & Grooming",
  "Fitness",
];

const EMPTY_DEAL_FORM = {
  id: "",
  title: "",
  description: "",
  highlightsText: "",
  imageUrl: "",
  category: "Tech & Gadgets" as CategoryName,
  originalPrice: "",
  dealPrice: "",
  primaryStore: "Amazon" as StoreName,
  primaryUrl: "",
  fallbackStore: "" as "" | StoreName,
  fallbackUrl: "",
  couponCode: "",
  collections: [] as string[],
  badge: "" as "" | DealBadge,
  status: "active" as DealStatus,
};

export function AdminDashboard({
  initialAuthenticated,
}: {
  initialAuthenticated: boolean;
}) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [pin, setPin] = useState("");
  const [authError, setAuthError] = useState("");
  const [tab, setTab] = useState<TabKey>("overview");

  const [deals, setDeals] = useState<Deal[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [dealSearch, setDealSearch] = useState("");
  const [dealStatusFilter, setDealStatusFilter] = useState<"all" | DealStatus>(
    "all"
  );

  const [showDealForm, setShowDealForm] = useState(false);
  const [dealForm, setDealForm] = useState(EMPTY_DEAL_FORM);
  const [savingDeal, setSavingDeal] = useState(false);

  const [socialDeal, setSocialDeal] = useState<Deal | null>(null);
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const [newColTitle, setNewColTitle] = useState("");
  const [newColSubtitle, setNewColSubtitle] = useState("");
  const [settingsSaved, setSettingsSaved] = useState(false);

  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [extractUrl, setExtractUrl] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractMsg, setExtractMsg] = useState("");
  const [duplicateWarning, setDuplicateWarning] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [imgPreviewError, setImgPreviewError] = useState(false);
  const [postAfterSave, setPostAfterSave] = useState(false);
  const [healthChecking, setHealthChecking] = useState(false);
  const [healthResults, setHealthResults] = useState<
    { dealId: string; title: string; store: string; healthy: boolean; note: string }[]
  >([]);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkUrls, setBulkUrls] = useState("");
  const [bulkImporting, setBulkImporting] = useState(false);
  const [tgToast, setTgToast] = useState("");
  const [syncingCuelinks, setSyncingCuelinks] = useState(false);
  const [refreshingDeals, setRefreshingDeals] = useState(false);
  const [cleaningOld, setCleaningOld] = useState(false);
  const [restoreMsg, setRestoreMsg] = useState("");
  const bookmarkletRef = useRef<HTMLAnchorElement>(null);
  const [copiedBookmarklet, setCopiedBookmarklet] = useState(false);

  const loadAllData = useCallback(async () => {
    const [dealsRes, analyticsRes, settingsRes, subsRes] = await Promise.all([
      fetch("/api/deals?all=1"),
      fetch("/api/admin/analytics"),
      fetch("/api/settings"),
      fetch("/api/subscribe"),
    ]);

    if (dealsRes.ok) {
      const d = await dealsRes.json();
      setDeals(d.deals || []);
      setCollections(d.collections || []);
    }
    if (analyticsRes.ok) {
      setAnalytics(await analyticsRes.json());
    }
    if (settingsRes.ok) {
      const s = await settingsRes.json();
      setSettings(s.settings);
    }
    if (subsRes.ok) {
      const sub = await subsRes.json();
      setSubscribers(sub.subscribers || []);
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    const timer = setTimeout(() => {
      void loadAllData();

      if (typeof window !== "undefined") {
        const sp = new URLSearchParams(window.location.search);
        if (sp.get("quick_add") === "1") {
          const url = sp.get("url") || "";
          const title = sp.get("title") || "";
          const img = sp.get("img") || "";
          const dp = sp.get("dp") || "";
          const mrp = sp.get("mrp") || "";
          const hlRaw = sp.get("hl") || "";
          const highlightsText = hlRaw
            ? hlRaw
                .split("||")
                .map((s) => s.trim())
                .filter(Boolean)
                .join("\n")
            : "";
          const store = url ? detectStoreFromUrl(url) : "Amazon";
          const category = detectCategoryFromText(`${title} ${url}`, store);

          setDealForm({
            ...EMPTY_DEAL_FORM,
            title,
            primaryUrl: url,
            imageUrl: img,
            dealPrice: dp,
            originalPrice: mrp || dp,
            highlightsText,
            primaryStore: store,
            category,
            description: title
              ? `${title} available on ${store}.`
              : "",
          });
          setExtractUrl(url);
          setExtractMsg("✓ Auto-grabbed directly from your browser tab!");
          setShowDealForm(true);
          window.history.replaceState({}, "", "/admin");
        }

        if (bookmarkletRef.current) {
          bookmarkletRef.current.setAttribute(
            "href",
            buildBookmarkletCode(window.location.origin)
          );
        }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [authenticated, loadAllData, tab]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const res = await fetch("/api/admin/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    if (res.ok) {
      setAuthenticated(true);
      setPin("");
    } else {
      const data = await res.json();
      setAuthError(data.error || "Invalid PIN");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuthenticated(false);
  };

  const openAddDeal = () => {
    setDealForm(EMPTY_DEAL_FORM);
    setExtractUrl("");
    setExtractMsg("");
    setDuplicateWarning(null);
    setImgPreviewError(false);
    setPostAfterSave(false);
    setShowDealForm(true);
  };

  const openEditDeal = (deal: Deal) => {
    setDuplicateWarning(null);
    setImgPreviewError(false);
    setPostAfterSave(false);
    setDealForm({
      id: deal.id,
      title: deal.title,
      description: deal.description,
      highlightsText: deal.highlights.join("\n"),
      imageUrl: deal.imageUrl,
      category: deal.category,
      originalPrice: String(deal.originalPrice),
      dealPrice: String(deal.dealPrice),
      primaryStore: deal.primaryStore,
      primaryUrl: deal.primaryUrl,
      fallbackStore: deal.fallbackStore || "",
      fallbackUrl: deal.fallbackUrl || "",
      couponCode: deal.couponCode || "",
      collections: deal.collections || [],
      badge: deal.badge || "",
      status: deal.status,
    });
    setShowDealForm(true);
  };

  const saveDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDeal(true);
    try {
      const payload = {
        title: dealForm.title,
        description: dealForm.description,
        highlights: dealForm.highlightsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        imageUrl: dealForm.imageUrl,
        category: dealForm.category,
        originalPrice: Number(dealForm.originalPrice),
        dealPrice: Number(dealForm.dealPrice),
        primaryStore: dealForm.primaryStore,
        primaryUrl: dealForm.primaryUrl,
        fallbackStore: dealForm.fallbackStore || undefined,
        fallbackUrl: dealForm.fallbackUrl || undefined,
        couponCode: dealForm.couponCode || undefined,
        collections: dealForm.collections,
        badge: dealForm.badge || undefined,
        status: dealForm.status,
      };

      const res = dealForm.id
        ? await fetch(`/api/deals/${dealForm.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/deals", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

      if (res.ok) {
        const savedData = await res.json();
        const savedId = savedData?.deal?.id || dealForm.id;
        setShowDealForm(false);
        if (postAfterSave && savedId) {
          await postToTelegram(savedId);
        }
        await loadAllData();
      }
    } finally {
      setSavingDeal(false);
    }
  };

  const updateDealStatus = async (id: string, status: DealStatus) => {
    await fetch(`/api/deals/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadAllData();
  };

  const deleteDeal = async (id: string) => {
    if (!confirm("Delete this deal permanently?")) return;
    await fetch(`/api/deals/${id}`, { method: "DELETE" });
    setSelectedDealIds((prev) => prev.filter((x) => x !== id));
    await loadAllData();
  };

  const [selectedDealIds, setSelectedDealIds] = useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const toggleDealSelect = (id: string) => {
    setSelectedDealIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    const visibleIds = filteredDeals.map((d) => d.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedDealIds.includes(id));
    if (allSelected) {
      setSelectedDealIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedDealIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const bulkDeleteDeals = async () => {
    if (selectedDealIds.length === 0) return;
    if (
      !confirm(
        `Permanently delete ${selectedDealIds.length} selected deal(s)?`
      )
    )
      return;
    setBulkDeleting(true);
    try {
      const res = await fetch("/api/deals", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedDealIds }),
      });
      if (res.ok) {
        const count = selectedDealIds.length;
        setSelectedDealIds([]);
        setTgToast(`✓ Deleted ${count} deal(s)`);
        setTimeout(() => setTgToast(""), 2500);
        await loadAllData();
      }
    } finally {
      setBulkDeleting(false);
    }
  };

  const createCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColTitle.trim()) return;
    const res = await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newColTitle,
        subtitle: newColSubtitle,
      }),
    });
    if (res.ok) {
      setNewColTitle("");
      setNewColSubtitle("");
      await loadAllData();
    }
  };

  const deleteCollection = async (id: string) => {
    await fetch(`/api/collections?id=${id}`, { method: "DELETE" });
    await loadAllData();
  };

  const handleReportAction = async (
    reportId: string,
    action: "resolve" | "expire_deal"
  ) => {
    await fetch(`/api/admin/reports/${reportId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    await loadAllData();
  };

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2500);
    }
  };

  const copyText = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedType(key);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const bumpDealToTop = async (id: string) => {
    const now = new Date().toISOString();
    await fetch(`/api/deals/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ createdAt: now, status: "active" }),
    });
    setTgToast("✓ Deal bumped to top of homepage!");
    setTimeout(() => setTgToast(""), 3000);
    await loadAllData();
  };

  const cloneDeal = (deal: Deal) => {
    setDuplicateWarning(null);
    setImgPreviewError(false);
    setPostAfterSave(false);
    setDealForm({
      id: "",
      title: `${deal.title} (Variant)`,
      description: deal.description,
      highlightsText: deal.highlights.join("\n"),
      imageUrl: deal.imageUrl,
      category: deal.category,
      originalPrice: String(deal.originalPrice),
      dealPrice: String(deal.dealPrice),
      primaryStore: deal.primaryStore,
      primaryUrl: deal.primaryUrl,
      fallbackStore: deal.fallbackStore || "",
      fallbackUrl: deal.fallbackUrl || "",
      couponCode: deal.couponCode || "",
      collections: deal.collections || [],
      badge: deal.badge || "",
      status: "active",
    });
    setShowDealForm(true);
  };

  const handleExtractUrl = async () => {
    if (!extractUrl.trim()) return;
    setExtracting(true);
    setExtractMsg("");
    setDuplicateWarning(null);
    try {
      const res = await fetch("/api/admin/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: extractUrl.trim() }),
      });
      if (res.ok) {
        const { draft, duplicateDeal } = await res.json();
        if (duplicateDeal) {
          setDuplicateWarning(duplicateDeal);
        }
        setImgPreviewError(false);
        setDealForm((prev) => ({
          ...prev,
          title: draft.title || prev.title,
          description: draft.description || prev.description,
          highlightsText: (draft.highlights || []).join("\n"),
          imageUrl: draft.imageUrl || prev.imageUrl,
          primaryStore: draft.primaryStore || prev.primaryStore,
          category: draft.category || prev.category,
          primaryUrl: extractUrl.trim(),
          dealPrice: draft.estimatedPrice
            ? String(draft.estimatedPrice)
            : prev.dealPrice,
          originalPrice: draft.estimatedOriginalPrice
            ? String(draft.estimatedOriginalPrice)
            : prev.originalPrice,
        }));
        setExtractMsg(
          draft.usedAi
            ? "✓ Extracted & polished with AI!"
            : "✓ Extracted metadata! Verify prices & save."
        );
      } else {
        setExtractMsg("Could not fetch URL — you can fill fields manually.");
      }
    } finally {
      setExtracting(false);
    }
  };

  const runHealthCheck = async () => {
    setHealthChecking(true);
    try {
      const res = await fetch("/api/admin/health-check", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setHealthResults(data.results || []);
      }
    } finally {
      setHealthChecking(false);
    }
  };

  const exportSubscribersCsv = () => {
    const rows = [
      "Contact,Channel,Category,Joined",
      ...subscribers.map(
        (s) => `"${s.contact}","${s.channel}","${s.category}","${s.createdAt}"`
      ),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "deal8-subscribers.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const postToTelegram = async (dealId: string) => {
    setTgToast("Posting to Telegram...");
    const res = await fetch("/api/admin/telegram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dealId }),
    });
    const data = await res.json();
    if (res.ok) {
      setTgToast("✓ Posted to Telegram channel!");
    } else {
      setTgToast(data.error || "Telegram post failed.");
    }
    setTimeout(() => setTgToast(""), 3500);
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkImporting(true);
    try {
      const res = await fetch("/api/admin/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: bulkUrls }),
      });
      if (res.ok) {
        setShowBulkImport(false);
        setBulkUrls("");
        await loadAllData();
      }
    } finally {
      setBulkImporting(false);
    }
  };

  const syncCuelinksOffers = async () => {
    setSyncingCuelinks(true);
    setTgToast("Syncing offers from Cuelinks...");
    try {
      const res = await fetch("/api/admin/cuelinks-sync", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setTgToast(`✓ Imported ${data.importedCount} new Cuelinks deals!`);
        await loadAllData();
      } else {
        setTgToast(data.error || "Cuelinks sync failed.");
      }
    } finally {
      setSyncingCuelinks(false);
      setTimeout(() => setTgToast(""), 4000);
    }
  };

  const runAutoRefresh = async () => {
    setRefreshingDeals(true);
    setTgToast("Checking live prices & stock...");
    try {
      const res = await fetch("/api/cron/refresh-deals", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setTgToast(
          `✓ Checked ${data.checked} deals • ${data.priceDrops} price drops • ${data.flaggedOos} flagged OOS`
        );
        await loadAllData();
      } else {
        setTgToast("Auto-refresh failed.");
      }
    } finally {
      setRefreshingDeals(false);
      setTimeout(() => setTgToast(""), 4500);
    }
  };

  const cleanOldDeals = async () => {
    setCleaningOld(true);
    try {
      const res = await fetch("/api/admin/cleanup", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setTgToast(`✓ Archived ${data.archivedCount} deals older than 14 days.`);
        await loadAllData();
      }
    } finally {
      setCleaningOld(false);
      setTimeout(() => setTgToast(""), 4000);
    }
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoreMsg("");
    try {
      const text = await file.text();
      const res = await fetch("/api/admin/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: text,
      });
      const data = await res.json();
      if (res.ok) {
        setRestoreMsg(`✓ Restored ${data.dealsCount} deals from backup!`);
        await loadAllData();
      } else {
        setRestoreMsg(data.error || "Restore failed.");
      }
    } catch {
      setRestoreMsg("Invalid JSON file.");
    }
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600 flex items-center justify-center text-white">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                deal8.in Admin
              </h1>
              <p className="text-xs text-slate-500">
                Enter your Admin PIN to manage deals &amp; clicks
              </p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Admin PIN
              </label>
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter your Admin PIN"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-orange-500 outline-none text-sm"
                autoFocus
              />
            </div>
            {authError && (
              <p className="text-xs font-semibold text-rose-600">{authError}</p>
            )}
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-slate-900 hover:bg-orange-600 text-white font-bold text-sm transition"
            >
              Unlock Dashboard
            </button>
          </form>

          <p className="text-[11px] text-slate-400 text-center">
            Tip: Set <code className="font-mono">ADMIN_PIN</code> in{" "}
            <code className="font-mono">.env.local</code> before deploying live.
          </p>
          <div className="text-center">
            <Link
              href="/"
              className="text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              ← Back to deal8.in Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredDeals = deals.filter((d) => {
    if (dealStatusFilter !== "all" && d.status !== dealStatusFilter) {
      return false;
    }
    return `${d.title} ${d.primaryStore} ${d.category}`
      .toLowerCase()
      .includes(dealSearch.toLowerCase());
  });

  const openReports = (analytics?.reports || []).filter((r) => !r.resolved);
  const liveDiscountPreview = calculateDiscount(
    Number(dealForm.originalPrice),
    Number(dealForm.dealPrice)
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Admin Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <img
                src="/logo.svg"
                alt="deal8.in logo"
                className="w-8 h-8 rounded-lg"
              />
              <span className="font-extrabold text-base">deal8.in</span>
            </Link>
            <span className="text-xs px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-medium">
              Control Room
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={openAddDeal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add Deal</span>
            </button>
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold transition"
            >
              <span>View Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6 flex-1">
        {/* Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              ["overview", "Overview", BarChart3],
              ["deals", `Deals (${deals.length})`, ShoppingBag],
              ["collections", `Collections (${collections.length})`, FolderKanban],
              [
                "reports",
                `Reports (${openReports.length})`,
                Flag,
              ],
              ["subscribers", `Alerts (${subscribers.length})`, BellRing],
              ["automation", "Automation", Bot],
              ["others", "Others", Boxes],
              ["settings", "Affiliate Settings", SettingsIcon],
            ] as [TabKey, string, React.ComponentType<{ className?: string }>][]
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition ${
                tab === key
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* OVERVIEW TAB */}
        {tab === "overview" && analytics && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Total Outbound Clicks
                </p>
                <p className="text-3xl font-extrabold text-slate-900 mt-1">
                  {analytics.summary.totalClicks}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Active Deals
                </p>
                <p className="text-3xl font-extrabold text-emerald-600 mt-1">
                  {analytics.summary.activeDeals}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Expired / OOS
                </p>
                <p className="text-3xl font-extrabold text-slate-700 mt-1">
                  {analytics.summary.expiredDeals +
                    analytics.summary.outOfStockDeals}
                </p>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-semibold text-slate-500 uppercase">
                  Open User Reports
                </p>
                <p className="text-3xl font-extrabold text-rose-600 mt-1">
                  {analytics.summary.openReportsCount}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Store Clicks */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <h2 className="font-bold text-slate-900">
                  Clicks by Store Platform
                </h2>
                <div className="space-y-3">
                  {Object.entries(analytics.storeClicks)
                    .sort((a, b) => b[1] - a[1])
                    .map(([store, count]) => {
                      const pct = analytics.summary.totalClicks
                        ? Math.round(
                            (count / analytics.summary.totalClicks) * 100
                          )
                        : 0;
                      return (
                        <div key={store} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span>{store}</span>
                            <span>
                              {count} clicks ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-orange-500 rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Top Performing Deals */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                <h2 className="font-bold text-slate-900">Top Clicked Deals</h2>
                <div className="divide-y divide-slate-100">
                  {analytics.topDeals.map((d) => (
                    <div
                      key={d.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {d.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {d.primaryStore} • {formatINR(d.dealPrice)}
                        </p>
                      </div>
                      <span className="shrink-0 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-bold text-slate-800">
                        {d.clicks} clicks
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Traffic Sources Breakdown */}
            {analytics.sourceClicks &&
              Object.keys(analytics.sourceClicks).length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-slate-900">
                      Clicks by Traffic Source (Recent {analytics.recentClicks.length}+ Logs)
                    </h2>
                    <span className="text-[11px] text-slate-400">
                      Use ?src=reels / ?src=telegram
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(analytics.sourceClicks)
                      .sort((a, b) => b[1] - a[1])
                      .map(([src, count]) => (
                        <div
                          key={src}
                          className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                        >
                          <span className="font-bold uppercase text-slate-800">
                            {src}
                          </span>
                          <span className="ml-2 font-extrabold text-orange-600">
                            {count}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              )}

            {/* Recent Click Activity */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h2 className="font-bold text-slate-900 mb-3">
                Live Outbound Click Log
              </h2>
              <div className="divide-y divide-slate-100">
                {analytics.recentClicks.slice(0, 8).map((c) => (
                  <div
                    key={c.id}
                    className="py-2 flex items-center justify-between gap-4 text-xs"
                  >
                    <span className="font-medium text-slate-800 truncate">
                      {c.dealTitle}
                    </span>
                    <div className="flex items-center gap-3 shrink-0 text-slate-500">
                      {c.source && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-bold uppercase text-slate-600">
                          {c.source}
                        </span>
                      )}
                      <span className="font-semibold text-slate-700">
                        {c.store}
                      </span>
                      <span>{formatRelativeTime(c.timestamp)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* DEALS TAB */}
        {tab === "deals" && (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={dealSearch}
                  onChange={(e) => setDealSearch(e.target.value)}
                  placeholder="Filter deals by title, store, category..."
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm w-full sm:w-72 outline-none focus:border-orange-400"
                />
                <select
                  value={dealStatusFilter}
                  onChange={(e) =>
                    setDealStatusFilter(e.target.value as "all" | DealStatus)
                  }
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700 outline-none"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active Only</option>
                  <option value="out_of_stock">Out of Stock</option>
                  <option value="expired">Expired</option>
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={healthChecking}
                  onClick={runHealthCheck}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
                >
                  {healthChecking ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Activity className="w-4 h-4 text-emerald-600" />
                  )}
                  <span>Check Link Health</span>
                </button>
                <button
                  type="button"
                  disabled={refreshingDeals}
                  onClick={runAutoRefresh}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
                >
                  <RefreshCw
                    className={`w-4 h-4 text-indigo-600 ${
                      refreshingDeals ? "animate-spin" : ""
                    }`}
                  />
                  <span>Auto-Refresh Prices</span>
                </button>
                <button
                  type="button"
                  disabled={syncingCuelinks}
                  onClick={syncCuelinksOffers}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
                >
                  <Download className="w-4 h-4 text-emerald-600" />
                  <span>Sync Cuelinks</span>
                </button>
                <button
                  type="button"
                  disabled={cleaningOld}
                  onClick={cleanOldDeals}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
                >
                  <Trash2 className="w-4 h-4 text-rose-500" />
                  <span>Archive Old (&gt;14d)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowBulkImport(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition"
                >
                  <UploadCloud className="w-4 h-4 text-orange-600" />
                  <span>Bulk Import URLs</span>
                </button>
                <button
                  type="button"
                  onClick={openAddDeal}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-orange-600 text-white text-xs font-bold transition"
                >
                  <Plus className="w-4 h-4" /> Add New Deal
                </button>
              </div>
            </div>

            {tgToast && (
              <div className="px-4 py-2.5 bg-sky-50 border-b border-sky-200 text-xs font-semibold text-sky-900">
                {tgToast}
              </div>
            )}

            {/* 1-Click Chrome Bookmarklet Bar */}
            <div className="px-4 py-3 bg-gradient-to-r from-orange-50 to-amber-50 border-b border-orange-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-700">
                <span className="font-bold text-orange-900">
                  ⚡ 5-Second Deal Grabber:
                </span>{" "}
                Drag this button to your Chrome Bookmarks Bar. Click it on any
                Amazon / Flipkart / Myntra product page to auto-fill Title,
                Image &amp; Price!
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  ref={bookmarkletRef}
                  href="#bookmarklet"
                  onClick={(e) => e.preventDefault()}
                  draggable
                  className="px-3.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-extrabold shadow-xs cursor-grab active:cursor-grabbing"
                >
                  + Add to deal8.in
                </a>
                <button
                  type="button"
                  onClick={() => {
                    const code = buildBookmarkletCode(window.location.origin);
                    navigator.clipboard.writeText(code);
                    setCopiedBookmarklet(true);
                    setTimeout(() => setCopiedBookmarklet(false), 2000);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-orange-300 bg-white hover:bg-orange-100 text-orange-900 text-xs font-bold transition"
                >
                  {copiedBookmarklet ? "✓ Copied Code" : "Copy Code"}
                </button>
              </div>
            </div>

            {healthResults.length > 0 && (
              <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-600">
                    Link Health Report ({healthResults.filter((r) => !r.healthy).length} issues)
                  </span>
                  <button
                    type="button"
                    onClick={() => setHealthResults([])}
                    className="text-xs text-slate-500 hover:underline"
                  >
                    Hide
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {healthResults.map((r) => (
                    <div
                      key={r.dealId}
                      className={`p-2.5 rounded-xl border text-xs ${
                        r.healthy
                          ? "bg-white border-emerald-200 text-slate-700"
                          : "bg-rose-50 border-rose-200 text-rose-800"
                      }`}
                    >
                      <p className="font-semibold truncate">{r.title}</p>
                      <p className="text-[11px] opacity-80">
                        {r.store}: {r.note}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedDealIds.length > 0 && (
              <div className="bg-rose-50 border-b border-rose-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-rose-800">
                  {selectedDealIds.length} deal(s) selected
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedDealIds([])}
                    className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    disabled={bulkDeleting}
                    onClick={bulkDeleteDeals}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    {bulkDeleting
                      ? "Deleting..."
                      : `Delete Selected (${selectedDealIds.length})`}
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="pl-4 pr-2 py-3 w-10">
                      <input
                        type="checkbox"
                        aria-label="Select all visible deals"
                        checked={
                          filteredDeals.length > 0 &&
                          filteredDeals.every((d) =>
                            selectedDealIds.includes(d.id)
                          )
                        }
                        onChange={toggleSelectAllFiltered}
                        className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                      />
                    </th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Store</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Clicks</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDeals.map((deal) => (
                    <tr
                      key={deal.id}
                      className={`hover:bg-slate-50/70 ${
                        selectedDealIds.includes(deal.id) ? "bg-rose-50/40" : ""
                      }`}
                    >
                      <td className="pl-4 pr-2 py-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${deal.title}`}
                          checked={selectedDealIds.includes(deal.id)}
                          onChange={() => toggleDealSelect(deal.id)}
                          className="w-4 h-4 rounded border-slate-300 text-rose-600 focus:ring-rose-500 cursor-pointer"
                        />
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <p className="font-semibold text-slate-900 truncate">
                          {deal.title}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            const url = `${window.location.origin}/go/${deal.slug}?src=reels`;
                            navigator.clipboard.writeText(url);
                            setTgToast(`✓ Copied ${url}`);
                            setTimeout(() => setTgToast(""), 2500);
                          }}
                          title="Copy Reels/Bio tracking link"
                          className="text-xs text-slate-400 hover:text-orange-600 font-mono inline-flex items-center gap-1 transition"
                        >
                          <span>/go/{deal.slug}</span>
                          <Copy className="w-3 h-3" />
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <StoreBadge store={deal.primaryStore} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-bold text-slate-900">
                          {formatINR(deal.dealPrice)}
                        </span>
                        <span className="text-xs text-emerald-600 font-semibold ml-1.5">
                          -{deal.discountPercent}%
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-700">
                        {deal.clicks}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={deal.status}
                          onChange={(e) =>
                            updateDealStatus(
                              deal.id,
                              e.target.value as DealStatus
                            )
                          }
                          className={`text-xs font-bold px-2.5 py-1 rounded-lg border outline-none ${
                            deal.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : deal.status === "out_of_stock"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-rose-50 text-rose-700 border-rose-200"
                          }`}
                        >
                          <option value="active">Active</option>
                          <option value="out_of_stock">Out of Stock</option>
                          <option value="expired">Expired</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => bumpDealToTop(deal.id)}
                            title="Bump to Top of Homepage"
                            className="p-2 rounded-lg hover:bg-emerald-50 text-emerald-600 transition"
                          >
                            <ArrowUpCircle className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => cloneDeal(deal)}
                            title="Clone / Duplicate Deal"
                            className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition"
                          >
                            <CopyPlus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => postToTelegram(deal.id)}
                            title="Auto-Post to Telegram Channel"
                            className="p-2 rounded-lg hover:bg-sky-50 text-sky-600 transition"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setSocialDeal(deal)}
                            title="Generate Telegram / WhatsApp / Reels Caption"
                            className="p-2 rounded-lg hover:bg-orange-50 text-orange-600 transition"
                          >
                            <MessageSquareShare className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditDeal(deal)}
                            title="Edit Deal"
                            className="p-2 rounded-lg hover:bg-slate-100 text-slate-600 transition"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteDeal(deal.id)}
                            title="Delete Deal"
                            className="p-2 rounded-lg hover:bg-rose-50 text-rose-600 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* COLLECTIONS TAB */}
        {tab === "collections" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form
              onSubmit={createCollection}
              className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit"
            >
              <h2 className="font-bold text-slate-900">
                Create Collection (Reels / SEO)
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Collection Title
                </label>
                <input
                  type="text"
                  required
                  value={newColTitle}
                  onChange={(e) => setNewColTitle(e.target.value)}
                  placeholder="e.g. Hostel Essentials Under ₹999"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subtitle
                </label>
                <input
                  type="text"
                  value={newColSubtitle}
                  onChange={(e) => setNewColSubtitle(e.target.value)}
                  placeholder="Short description for shoppers"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-orange-600 text-white text-sm font-bold transition"
              >
                Create Collection
              </button>
            </form>

            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {collections.map((col) => (
                <div
                  key={col.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between"
                >
                  <div>
                    <h3 className="font-bold text-slate-900">{col.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {col.subtitle}
                    </p>
                    <p className="text-xs font-mono text-orange-600 mt-2">
                      /collections/{col.slug}
                    </p>
                  </div>
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                    <Link
                      href={`/collections/${col.slug}`}
                      target="_blank"
                      className="text-xs font-semibold text-slate-700 hover:underline"
                    >
                      Open Page →
                    </Link>
                    <button
                      type="button"
                      onClick={() => deleteCollection(col.id)}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* REPORTS TAB */}
        {tab === "reports" && analytics && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-bold text-slate-900">
              User Deal Reports Queue
            </h2>
            {analytics.reports.length === 0 ? (
              <p className="text-sm text-slate-500">
                No deal issues reported yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {analytics.reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-sm text-slate-900">
                        {rep.dealTitle}
                      </p>
                      <p className="text-xs text-slate-500">
                        Reason:{" "}
                        <strong className="text-rose-600">{rep.reason}</strong>{" "}
                        • {formatRelativeTime(rep.timestamp)}
                      </p>
                    </div>
                    {rep.resolved ? (
                      <span className="text-xs font-semibold text-emerald-700">
                        ✓ Resolved
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleReportAction(rep.id, "expire_deal")
                          }
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                        >
                          Mark Deal Expired
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReportAction(rep.id, "resolve")}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SUBSCRIBERS TAB */}
        {tab === "subscribers" && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                Price-Drop Alert Subscribers ({subscribers.length})
              </h2>
              {subscribers.length > 0 && (
                <button
                  type="button"
                  onClick={exportSubscribersCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700"
                >
                  <Download className="w-3.5 h-3.5" /> Export CSV
                </button>
              )}
            </div>
            {subscribers.length === 0 ? (
              <p className="text-sm text-slate-500">
                No alert subscribers yet. Visitors can subscribe from the
                homepage banner.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {subscribers.map((sub) => (
                  <div
                    key={sub.id}
                    className="py-2.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {sub.contact}
                      </p>
                      <p className="text-xs text-slate-500">
                        {sub.channel.toUpperCase()} • {sub.category}
                      </p>
                    </div>
                    <span className="text-xs text-slate-400">
                      {formatRelativeTime(sub.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SETTINGS TAB */}
        {tab === "automation" && <AutomationPanel />}
        {tab === "others" && <OthersPanel />}

        {tab === "settings" && settings && (
          <form
            onSubmit={saveSettings}
            className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-4"
          >
            <h2 className="font-bold text-lg text-slate-900">
              Affiliate Tags &amp; Channel Links
            </h2>
            <p className="text-xs text-slate-500">
              Your Amazon Associate tag is automatically appended to Amazon
              URLs inside <code className="font-mono">/go/[slug]</code>{" "}
              redirects.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Amazon Associate Tag
                </label>
                <input
                  type="text"
                  value={settings.amazonTag}
                  onChange={(e) =>
                    setSettings({ ...settings, amazonTag: e.target.value })
                  }
                  placeholder="deal8-21"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cuelinks Publisher ID
                </label>
                <input
                  type="text"
                  value={settings.cuelinksId}
                  onChange={(e) =>
                    setSettings({ ...settings, cuelinksId: e.target.value })
                  }
                  placeholder="Optional"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cuelinks API Key (Auto-Sync Offers)
                </label>
                <input
                  type="password"
                  value={settings.cuelinksApiKey || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, cuelinksApiKey: e.target.value })
                  }
                  placeholder="Optional Cuelinks Token"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telegram Channel URL
                </label>
                <input
                  type="url"
                  value={settings.telegramChannelUrl}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      telegramChannelUrl: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Contact Email
                </label>
                <input
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, contactEmail: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telegram Bot Token (Auto-Poster)
                </label>
                <input
                  type="password"
                  value={settings.telegramBotToken || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      telegramBotToken: e.target.value,
                    })
                  }
                  placeholder="123456:ABC-DEF..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telegram Channel Chat ID (Main)
                </label>
                <input
                  type="text"
                  value={settings.telegramChatId || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      telegramChatId: e.target.value,
                    })
                  }
                  placeholder="@deal8in or -100..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            {/* Optional Niche Telegram Channels (Auto-Routing by Category) */}
            <div className="pt-4 mt-2 border-t border-slate-100 space-y-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Niche Telegram Channels (Optional Auto-Routing)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Add your same Telegram bot as Admin in any niche channel below — matching category deals will auto cross-post there too.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fitness / Gym Deals Channel
                  </label>
                  <input
                    type="text"
                    value={settings.telegramFitnessChatId || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        telegramFitnessChatId: e.target.value,
                      })
                    }
                    placeholder="@deal8fitness"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tech &amp; Audio Deals Channel
                  </label>
                  <input
                    type="text"
                    value={settings.telegramTechChatId || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        telegramTechChatId: e.target.value,
                      })
                    }
                    placeholder="@deal8tech"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fashion Deals Channel
                  </label>
                  <input
                    type="text"
                    value={settings.telegramFashionChatId || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        telegramFashionChatId: e.target.value,
                      })
                    }
                    placeholder="@deal8fashion"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Beauty &amp; Grooming Channel
                  </label>
                  <input
                    type="text"
                    value={settings.telegramBeautyChatId || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        telegramBeautyChatId: e.target.value,
                      })
                    }
                    placeholder="@deal8beauty"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Home &amp; Kitchen Channel
                  </label>
                  <input
                    type="text"
                    value={settings.telegramHomeChatId || ""}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        telegramHomeChatId: e.target.value,
                      })
                    }
                    placeholder="@deal8home"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-orange-600 text-white text-sm font-bold transition"
              >
                Save Settings
              </button>
              {settingsSaved && (
                <span className="text-xs font-semibold text-emerald-700">
                  ✓ Settings saved!
                </span>
              )}
            </div>

            <div className="pt-5 mt-5 border-t border-slate-200 space-y-3">
              <h3 className="font-bold text-sm text-slate-900">
                Database Backup &amp; Restore
              </h3>
              <p className="text-xs text-slate-500">
                Download a full backup of your deals, clicks, and subscribers
                before major redeploys, or restore anytime.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="/api/admin/backup"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-800"
                >
                  <Download className="w-3.5 h-3.5" /> Download JSON Backup
                </a>
                <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer">
                  <UploadCloud className="w-3.5 h-3.5" /> Restore Backup
                  <input
                    type="file"
                    accept="application/json"
                    onChange={handleRestoreBackup}
                    className="hidden"
                  />
                </label>
              </div>
              {restoreMsg && (
                <p className="text-xs font-semibold text-emerald-700">
                  {restoreMsg}
                </p>
              )}
            </div>
          </form>
        )}
      </div>

      {/* ADD / EDIT DEAL MODAL */}
      {showDealForm && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowDealForm(false)}
        >
          <form
            onSubmit={saveDeal}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-lg font-extrabold text-slate-900">
                {dealForm.id ? "Edit Deal" : "Add New Deal"}
              </h2>
              <button
                type="button"
                onClick={() => setShowDealForm(false)}
                className="p-2 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!dealForm.id && (
              <div className="bg-orange-50/80 border border-orange-200 rounded-2xl p-3.5 space-y-2">
                <label className="text-xs font-bold text-orange-900 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-orange-600" />
                  AI URL Auto-Extractor (Paste Amazon / Flipkart / Myntra URL)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={extractUrl}
                    onChange={(e) => setExtractUrl(e.target.value)}
                    placeholder="https://www.amazon.in/dp/..."
                    className="flex-1 px-3 py-2 rounded-xl border border-orange-200 bg-white text-sm outline-none"
                  />
                  <button
                    type="button"
                    disabled={extracting}
                    onClick={handleExtractUrl}
                    className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition inline-flex items-center justify-center gap-1.5 shrink-0"
                  >
                    {extracting ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />{" "}
                        Extracting...
                      </>
                    ) : (
                      "Auto-Fill Deal"
                    )}
                  </button>
                </div>
                {extractMsg && (
                  <p className="text-xs font-semibold text-orange-800">
                    {extractMsg}
                  </p>
                )}
                {duplicateWarning && (
                  <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5 flex items-center justify-between gap-2 text-xs text-rose-900">
                    <span>
                      ⚠️ Similar product already exists:{" "}
                      <strong>{duplicateWarning.title}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const existing = deals.find(
                          (d) => d.id === duplicateWarning.id
                        );
                        if (existing) openEditDeal(existing);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold shrink-0"
                    >
                      Edit Existing
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Title *
                </label>
                <input
                  type="text"
                  required
                  value={dealForm.title}
                  onChange={(e) =>
                    setDealForm({ ...dealForm, title: e.target.value })
                  }
                  placeholder="e.g. Sony WH-CH520 Wireless Headphones"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Short Description
                </label>
                <input
                  type="text"
                  value={dealForm.description}
                  onChange={(e) =>
                    setDealForm({ ...dealForm, description: e.target.value })
                  }
                  placeholder="1-line summary for shoppers"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Original Price (MRP ₹) *
                </label>
                <input
                  type="number"
                  required
                  value={dealForm.originalPrice}
                  onChange={(e) =>
                    setDealForm({ ...dealForm, originalPrice: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deal Price (₹) *{" "}
                  {liveDiscountPreview > 0 && (
                    <span className="text-emerald-600 font-bold">
                      ({liveDiscountPreview}% OFF)
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  required
                  value={dealForm.dealPrice}
                  onChange={(e) =>
                    setDealForm({ ...dealForm, dealPrice: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Store *
                </label>
                <select
                  value={dealForm.primaryStore}
                  onChange={(e) =>
                    setDealForm({
                      ...dealForm,
                      primaryStore: e.target.value as StoreName,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {STORES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={dealForm.category}
                  onChange={(e) =>
                    setDealForm({
                      ...dealForm,
                      category: e.target.value as CategoryName,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Primary Affiliate / Product URL *
                </label>
                <input
                  type="url"
                  required
                  value={dealForm.primaryUrl}
                  onChange={(e) =>
                    setDealForm({ ...dealForm, primaryUrl: e.target.value })
                  }
                  placeholder="https://www.amazon.in/dp/..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fallback Store (Optional)
                </label>
                <select
                  value={dealForm.fallbackStore}
                  onChange={(e) =>
                    setDealForm({
                      ...dealForm,
                      fallbackStore: e.target.value as "" | StoreName,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="">None</option>
                  {STORES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fallback Store URL
                </label>
                <input
                  type="url"
                  value={dealForm.fallbackUrl}
                  onChange={(e) =>
                    setDealForm({ ...dealForm, fallbackUrl: e.target.value })
                  }
                  placeholder="https://www.flipkart.com/..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Image URL
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="url"
                    value={dealForm.imageUrl}
                    onChange={(e) => {
                      setImgPreviewError(false);
                      setDealForm({ ...dealForm, imageUrl: e.target.value });
                    }}
                    placeholder="https://..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                  {dealForm.imageUrl && (
                    <div className="w-12 h-12 rounded-xl border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {imgPreviewError ? (
                        <span className="text-[10px] font-bold text-rose-600 text-center px-1">
                          Broken
                        </span>
                      ) : (
                        <img
                          src={dealForm.imageUrl}
                          alt="Preview"
                          referrerPolicy="no-referrer"
                          onError={() => setImgPreviewError(true)}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Coupon Code (Optional)
                </label>
                <input
                  type="text"
                  value={dealForm.couponCode}
                  onChange={(e) =>
                    setDealForm({ ...dealForm, couponCode: e.target.value })
                  }
                  placeholder="e.g. SAVE200"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Badge
                </label>
                <select
                  value={dealForm.badge}
                  onChange={(e) =>
                    setDealForm({
                      ...dealForm,
                      badge: e.target.value as "" | DealBadge,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="">None</option>
                  <option value="Lowest Price">Lowest Price</option>
                  <option value="Hot Deal">Hot Deal</option>
                  <option value="Flash Sale">Flash Sale</option>
                  <option value="Staff Pick">Staff Pick</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Highlights (1 per line)
                </label>
                <textarea
                  rows={3}
                  value={dealForm.highlightsText}
                  onChange={(e) =>
                    setDealForm({ ...dealForm, highlightsText: e.target.value })
                  }
                  placeholder="Active Noise Cancellation&#10;40H Battery Life"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Add to Collections
                </label>
                <div className="flex flex-wrap gap-2">
                  {collections.map((col) => {
                    const checked = dealForm.collections.includes(col.slug);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => {
                          setDealForm({
                            ...dealForm,
                            collections: checked
                              ? dealForm.collections.filter(
                                  (c) => c !== col.slug
                                )
                              : [...dealForm.collections, col.slug],
                          });
                        }}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold border transition ${
                          checked
                            ? "bg-orange-100 border-orange-400 text-orange-800"
                            : "bg-slate-50 border-slate-200 text-slate-600"
                        }`}
                      >
                        {col.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={postAfterSave}
                  onChange={(e) => setPostAfterSave(e.target.checked)}
                  className="rounded border-slate-300 text-orange-600"
                />
                <span>Also auto-post to Telegram after saving</span>
              </label>

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setShowDealForm(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingDeal}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-orange-600 text-white text-sm font-bold transition"
                >
                  {savingDeal
                    ? "Saving..."
                    : postAfterSave
                    ? "Save & Post to Telegram"
                    : "Save Deal"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* BULK URL IMPORT MODAL */}
      {showBulkImport && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowBulkImport(false)}
        >
          <form
            onSubmit={handleBulkImport}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                Bulk Import Product URLs (Up to 10)
              </h2>
              <button
                type="button"
                onClick={() => setShowBulkImport(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Paste Amazon, Flipkart, Myntra, Ajio, or Nykaa URLs (1 per line).
              We&apos;ll extract titles, images, and categories automatically.
            </p>
            <textarea
              rows={6}
              required
              value={bulkUrls}
              onChange={(e) => setBulkUrls(e.target.value)}
              placeholder={"https://www.amazon.in/dp/...\nhttps://www.flipkart.com/..."}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkImport(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={bulkImporting}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-orange-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                {bulkImporting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Importing...
                  </>
                ) : (
                  "Import Deals"
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SOCIAL CAPTION GENERATOR MODAL */}
      {socialDeal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSocialDeal(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900">
                Social Caption Generator
              </h2>
              <button
                type="button"
                onClick={() => setSocialDeal(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {(["telegram", "whatsapp", "reels"] as const).map((channel) => {
              const captions = generateSocialCaption(
                socialDeal,
                typeof window !== "undefined"
                  ? window.location.origin
                  : "https://deal8.in"
              );
              return (
                <div key={channel} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-500">
                      {channel} Post
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(captions[channel], channel)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-orange-600 hover:underline"
                    >
                      {copiedType === channel ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Copy
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-wrap font-sans">
                    {captions[channel]}
                  </pre>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
