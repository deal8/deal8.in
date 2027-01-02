import { NextRequest, NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";
import { calculateDiscount, slugify } from "@/lib/affiliate";
import {
  classifyCategoryWithConfidence,
  computeDealScore,
  detectCategoryFromText,
  detectStoreFromUrl,
  extractDealFromUrl,
  isLikelyProductUrl,
  normalizeProductUrl,
} from "@/lib/intelligence";
import {
  TELEGRAM_MAX_DAILY_POSTS,
  computeTelegramDemandScore,
  countTelegramPostsLast24h,
  evaluateTelegramWorthiness,
  getConfiguredNicheChannels,
  getNicheChannelKey,
  getWeeklyRecapKeyIST,
  isRealProductImage,
  isTelegramQuietHoursIST,
  publishDealToSingleChannel,
  publishDealToTelegram,
  publishWeeklyRecapToTelegram,
  recordChannelPost,
  recordTelegramPostedTitle,
  wasSimilarDealPostedRecently,
} from "@/lib/telegram";
import {
  FB_MAX_DAILY_POSTS,
  IG_MAX_DAILY_POSTS,
  countPostsLast24h,
  getMetaConfig,
  pickBestMetaCandidate,
  pickTopMetaCandidates,
  publishCarouselToInstagram,
  publishDealToFacebookPage,
  publishDealToInstagram,
} from "@/lib/meta";
import { isSafeHttpUrl } from "@/lib/validation";
import { syncAutoCollections } from "@/lib/autoContent";
import {
  fetchRssCandidates,
  getConfiguredRssFeeds,
} from "@/lib/rssImporter";
import { AutomationRunLog, Deal } from "@/lib/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const OFFER_SCAN_TIME_BUDGET_MS = 20000;
const OFFER_BATCH_SIZE = 8;

interface CuelinksOffer {
  id?: string | number;
  title?: string;
  description?: string;
  url?: string;
  affiliate_url?: string;
  image_url?: string;
  coupon_code?: string;
  store_name?: string;
}

function safeIntParam(
  raw: string | null,
  fallback: number,
  min: number,
  max: number
): number {
  if (raw === null || raw.trim() === "") return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

const autopilotGlobal = globalThis as typeof globalThis & {
  __deal8AutopilotStartedAt?: number;
};

async function runAutopilot(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const querySecret = req.nextUrl.searchParams.get("secret");
  const isCronAuth =
    Boolean(cronSecret) &&
    (authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret);
  const isAdmin = await isAdminAuthenticated();

  if (!isAdmin && !isCronAuth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Prevent overlapping cron + manual admin runs from double-importing or double-posting to Telegram
  const runningSince = autopilotGlobal.__deal8AutopilotStartedAt || 0;
  if (runningSince && Date.now() - runningSince < 90000) {
    return NextResponse.json({
      ok: true,
      skipped: true,
      reason: "autopilot_already_running",
    });
  }
  autopilotGlobal.__deal8AutopilotStartedAt = Date.now();

  try {

  const expireDays = safeIntParam(req.nextUrl.searchParams.get("expireDays"), 7, 1, 90);
  const removeDays = safeIntParam(
    req.nextUrl.searchParams.get("removeDays"),
    14,
    expireDays,
    180
  );
  const maxImport = safeIntParam(req.nextUrl.searchParams.get("limit"), 12, 0, 20);
  const pagesToScan = safeIntParam(req.nextUrl.searchParams.get("pages"), 3, 1, 5);
  const maxTgPosts = safeIntParam(req.nextUrl.searchParams.get("tgLimit"), 1, 0, 5);

  const db = readDb();
  const now = new Date();
  const nowIso = now.toISOString();
  const expireCutoffMs = now.getTime() - expireDays * 24 * 60 * 60 * 1000;
  const removeCutoffMs = now.getTime() - removeDays * 24 * 60 * 60 * 1000;

  // 1) Auto-expire stale active deals & auto-remove long-expired deals
  let expiredCount = 0;
  let removedCount = 0;
  const keptDeals: Deal[] = [];

  for (const deal of db.deals) {
    const updatedMs = Date.parse(deal.updatedAt || deal.createdAt);
    if (deal.status === "expired" && Number.isFinite(updatedMs) && updatedMs < removeCutoffMs) {
      removedCount++;
      continue;
    }
    if (deal.status === "active" && Number.isFinite(updatedMs) && updatedMs < expireCutoffMs) {
      deal.status = "expired";
      deal.updatedAt = nowIso;
      expiredCount++;
    }
    keptDeals.push(deal);
  }
  db.deals = keptDeals;

  // 2) Auto-import ONLY REAL deals from Cuelinks API (never fake 1999/999 prices)
  const apiKey = db.settings.cuelinksApiKey || process.env.CUELINKS_API_KEY || "";
  const newlyImported: Deal[] = [];
  let skippedIncomplete = 0;
  let cuelinksStatus: string = apiKey ? "ok" : "skipped_no_api_key";
  const startPage = Math.max(1, Number(db.cuelinksNextPage || 1));
  let pagesScanned = 0;
  let nextPage = startPage;

  const rssFeeds = getConfiguredRssFeeds();
  const scanBudgetMs = getMetaConfig().accessToken ? 15000 : OFFER_SCAN_TIME_BUDGET_MS;
  const sourceParam = (req.nextUrl.searchParams.get("source") || "cuelinks").toLowerCase();
  let runCuelinks = true;
  let runRss = false;
  let activeSource: "cuelinks" | "rss" | "both" = "cuelinks";

  if (sourceParam === "rss" && rssFeeds.length > 0) {
    runCuelinks = false;
    runRss = true;
    activeSource = "rss";
  } else if (sourceParam === "both" && rssFeeds.length > 0) {
    runCuelinks = true;
    runRss = true;
    activeSource = "both";
  }

  const cuelinksLimit =
    runCuelinks && runRss ? Math.ceil(maxImport / 2) : runCuelinks ? maxImport : 0;

  if (!runCuelinks) {
    cuelinksStatus = apiKey ? "skipped_manual_rss" : "skipped_no_api_key";
  }

  if (runCuelinks && apiKey && cuelinksLimit > 0) {
    try {
      const collectedOffers: CuelinksOffer[] = [];
      let reachedEnd = false;

      // Scan 3 rotating pages IN PARALLEL (saves ~2s so more products get checked per run!)
      const pageNums = Array.from({ length: pagesToScan }, (_, i) => startPage + i);
      const pageResults = await Promise.all(
        pageNums.map(async (pageNum) => {
          try {
            const res = await fetch(
              `https://www.cuelinks.com/api/v2/offers.json?per_page=50&page=${pageNum}`,
              {
                headers: {
                  Authorization: `Token token="${apiKey}"`,
                  "Content-Type": "application/json",
                },
                signal: AbortSignal.timeout(7000),
              }
            );
            if (!res.ok) return { ok: false as const, status: res.status, offers: [] as CuelinksOffer[] };
            const json = await res.json();
            const pageOffers: CuelinksOffer[] = json?.offers || json?.data || [];
            return {
              ok: true as const,
              status: res.status,
              offers: Array.isArray(pageOffers) ? pageOffers : [],
            };
          } catch {
            return { ok: false as const, status: 0, offers: [] as CuelinksOffer[] };
          }
        })
      );

      for (let i = 0; i < pageResults.length; i++) {
        const pr = pageResults[i];
        if (!pr.ok) {
          if (i === 0) cuelinksStatus = pr.status ? `error_http_${pr.status}` : "error_network";
          break;
        }
        pagesScanned++;
        if (pr.offers.length === 0) {
          reachedEnd = true;
          break;
        }
        collectedOffers.push(...pr.offers);
      }

      // Only wrap back to page 1 when a truly empty page is returned (never on <50 offers!)
      nextPage = reachedEnd ? 1 : startPage + pagesScanned;

      // Prioritize major Indian stores (Amazon, Flipkart, Myntra, Ajio, Nykaa) before D2C
      const majorPriority = (o: CuelinksOffer) => {
        const st = detectStoreFromUrl(String(o.url || o.affiliate_url || ""));
        return st === "D2C" ? 1 : 0;
      };
      collectedOffers.sort((a, b) => majorPriority(a) - majorPriority(b));

      const scanStartMs = Date.now();
      const existingUrls = new Set(
        db.deals.map((d) => normalizeProductUrl(d.primaryUrl))
      );
      const existingTitles = new Set(
        db.deals.map((d) => d.title.toLowerCase())
      );

      // Pre-filter candidates in memory before hitting merchant sites
      const eligibleOffers: {
        offer: CuelinksOffer;
        rawTitle: string;
        targetUrl: string;
        sourceUrl: string;
      }[] = [];
      let skippedDuplicate = 0;

      for (const offer of collectedOffers) {
        const rawTitle = String(offer.title || "").trim();
        const targetUrl = String(offer.affiliate_url || offer.url || "").trim();
        const sourceUrl = String(offer.url || targetUrl).trim();
        if (!rawTitle || !targetUrl || !isSafeHttpUrl(targetUrl)) continue;
        if (!isLikelyProductUrl(sourceUrl)) {
          skippedIncomplete++;
          continue;
        }
        const normTarget = normalizeProductUrl(targetUrl);
        if (existingUrls.has(normTarget) || existingTitles.has(rawTitle.toLowerCase())) {
          skippedDuplicate++;
          continue;
        }
        existingUrls.add(normTarget);
        existingTitles.add(rawTitle.toLowerCase());
        eligibleOffers.push({ offer, rawTitle, targetUrl, sourceUrl });
      }

      if (cuelinksStatus === "ok" && collectedOffers.length === 0) {
        cuelinksStatus = `ok_empty_p${startPage}`;
      } else if (cuelinksStatus === "ok" && eligibleOffers.length === 0 && skippedDuplicate > 0) {
        cuelinksStatus = `ok_dupes_${skippedDuplicate}`;
      }

      if (cuelinksStatus.startsWith("ok") && eligibleOffers.length > 0) {
        // Fetch merchant pages in parallel batches with a hard 18s time budget
        // so Hostinger & cron-job.org never hit a 30s gateway timeout!
        for (let b = 0; b < eligibleOffers.length; b += OFFER_BATCH_SIZE) {
          if (newlyImported.length >= cuelinksLimit) break;
          if (Date.now() - scanStartMs >= scanBudgetMs) break;

          const batch = eligibleOffers.slice(b, b + OFFER_BATCH_SIZE);
          const drafts = await Promise.all(
            batch.map(async (item) => {
              const draft = isSafeHttpUrl(item.sourceUrl)
                ? await extractDealFromUrl(item.sourceUrl)
                : null;
              return { item, draft };
            })
          );

          for (const { item: { offer, rawTitle, targetUrl, sourceUrl }, draft } of drafts) {
            if (newlyImported.length >= cuelinksLimit) break;

            const offerImg = String(offer.image_url || "").trim();
            const bestImage =
              (draft?.imageUrl && isRealProductImage(draft.imageUrl) && draft.imageUrl) ||
              (isRealProductImage(offerImg) ? offerImg : "");

            const dealPrice =
              draft?.estimatedPrice && draft.estimatedPrice > 0
                ? Math.round(draft.estimatedPrice)
                : 0;
            const originalPrice =
              draft?.estimatedOriginalPrice && draft.estimatedOriginalPrice > dealPrice
                ? Math.round(draft.estimatedOriginalPrice)
                : dealPrice;
            const hasCoupon = Boolean(offer.coupon_code && String(offer.coupon_code).trim());
            const discountPercent = calculateDiscount(originalPrice, dealPrice);

            const title = (draft?.title || rawTitle).slice(0, 140);
            const store = detectStoreFromUrl(sourceUrl || targetUrl);

            // Website quality rule: require real product image + real price +
            // (10%+ OFF, OR coupon, OR high-demand hype product with low/any discount).
            // Telegram keeps its own stricter quality gates separately.
            if (!bestImage || dealPrice <= 0) {
              skippedIncomplete++;
              continue;
            }
            const demandScore = computeTelegramDemandScore({
              id: "",
              slug: "",
              title,
              description: "",
              highlights: [],
              imageUrl: bestImage,
              category: "Tech & Gadgets",
              originalPrice,
              dealPrice,
              discountPercent,
              priceHistory: [],
              primaryStore: store,
              primaryUrl: sourceUrl || targetUrl,
              collections: [],
              status: "active",
              clicks: 0,
              reportCount: 0,
              createdAt: nowIso,
              updatedAt: nowIso,
            });
            const isHypeProductDrop = demandScore >= 40 && discountPercent >= 3;
            const isMegaHypeProduct = demandScore >= 55;
            if (
              discountPercent < 10 &&
              !hasCoupon &&
              !isHypeProductDrop &&
              !isMegaHypeProduct
            ) {
              skippedIncomplete++;
              continue;
            }

            const normScrapedTitle = title.trim().toLowerCase();
            const normSourceUrl = normalizeProductUrl(sourceUrl || targetUrl);
            const baseSlug = slugify(title) || `offer-${Date.now()}`;

            // Post-scrape deduplication: catches two different Cuelinks offers pointing to the same product
            const isDuplicateProduct = db.deals.some((d) => {
              if (d.title.trim().toLowerCase() === normScrapedTitle) return true;
              if (normSourceUrl && normalizeProductUrl(d.primaryUrl) === normSourceUrl) return true;
              if (d.imageUrl === bestImage && d.dealPrice === dealPrice) return true;
              if (d.slug === baseSlug && d.dealPrice === dealPrice) return true;
              return false;
            });
            if (isDuplicateProduct) {
              skippedDuplicate++;
              continue;
            }

            let finalSlug = baseSlug;
            let counter = 2;
            while (db.deals.some((d) => d.slug === finalSlug)) {
              finalSlug = `${baseSlug}-${counter++}`;
            }

            const classified = classifyCategoryWithConfidence(title, store, {
              url: sourceUrl || targetUrl,
              description: String(offer.description || draft?.description || ""),
              storeName: String(offer.store_name || ""),
            });
            // Skip completely unclassifiable mystery products so they never pollute Tech & Gadgets
            if (classified.confidence <= 0) {
              skippedIncomplete++;
              continue;
            }
            const category = classified.category;

            const newDeal: Deal = {
              id: `deal-ap-${Date.now()}-${newlyImported.length}`,
              slug: finalSlug,
              title,
              description: String(draft?.description || offer.description || title)
                .trim()
                .slice(0, 220),
              highlights: draft?.highlights || [],
              imageUrl: bestImage,
              category,
              originalPrice,
              dealPrice,
              discountPercent,
              priceHistory: [{ date: nowIso.slice(0, 10), price: dealPrice }],
              primaryStore: store,
              primaryUrl: targetUrl,
              couponCode: offer.coupon_code
                ? String(offer.coupon_code).trim()
                : undefined,
              collections: [],
              badge:
                discountPercent >= 50
                  ? "Lowest Price"
                  : discountPercent >= 35
                  ? "Hot Deal"
                  : undefined,
              status: "active",
              clicks: 0,
              reportCount: 0,
              createdAt: nowIso,
              updatedAt: nowIso,
            };

            db.deals.unshift(newDeal);
            newlyImported.push(newDeal);
          }
        }
      }
    } catch {
      cuelinksStatus = "error_network";
    }
  }

  // 2b) Optional Public Deal RSS Feeds (Amazon / Flipkart / Myntra / Ajio / Nykaa)
  // Strips third-party affiliate tags so deal8.in attaches the owner's own tag on /go/[slug]
  let rssStatus: string = runRss ? "ok" : "disabled";
  if (runRss && rssFeeds.length > 0 && newlyImported.length < maxImport) {
    try {
      const rssCandidates = await fetchRssCandidates(rssFeeds, 10);
      const existingNorm = new Set(
        db.deals.map((d) => normalizeProductUrl(d.primaryUrl))
      );
      const existingTitlesRss = new Set(
        db.deals.map((d) => d.title.toLowerCase())
      );
      const freshRss = rssCandidates.filter((c) => {
        if (!isLikelyProductUrl(c.productUrl)) return false;
        const n = normalizeProductUrl(c.productUrl);
        const t = c.title.toLowerCase().trim();
        if (existingNorm.has(n) || (t && existingTitlesRss.has(t))) return false;
        existingNorm.add(n);
        if (t) existingTitlesRss.add(t);
        return true;
      });

      const rssStart = Date.now();
      for (let b = 0; b < freshRss.length; b += OFFER_BATCH_SIZE) {
        if (newlyImported.length >= maxImport) break;
        if (Date.now() - rssStart >= 10000) break;

        const batch = freshRss.slice(b, b + OFFER_BATCH_SIZE);
        const drafts = await Promise.all(
          batch.map(async (item) => ({
            item,
            draft: await extractDealFromUrl(item.productUrl),
          }))
        );

        for (const { item, draft } of drafts) {
          if (newlyImported.length >= maxImport) break;
          const bestImage =
            draft.imageUrl && isRealProductImage(draft.imageUrl)
              ? draft.imageUrl
              : "";
          const dealPrice =
            draft.estimatedPrice && draft.estimatedPrice > 0
              ? Math.round(draft.estimatedPrice)
              : 0;
          const originalPrice =
            draft.estimatedOriginalPrice && draft.estimatedOriginalPrice > dealPrice
              ? Math.round(draft.estimatedOriginalPrice)
              : dealPrice;
          const discountPercent = calculateDiscount(originalPrice, dealPrice);

          if (!bestImage || dealPrice <= 0 || discountPercent < 10) {
            skippedIncomplete++;
            continue;
          }

          const title = (draft.title || item.title || "Verified Store Deal").slice(0, 140);
          const baseSlug = slugify(title) || `deal-${Date.now()}`;
          let finalSlug = baseSlug;
          let counter = 2;
          while (db.deals.some((d) => d.slug === finalSlug)) {
            finalSlug = `${baseSlug}-${counter++}`;
          }

          const rssStore = draft.primaryStore || detectStoreFromUrl(item.productUrl);
          const rssCategory = detectCategoryFromText(title, rssStore, {
            url: item.productUrl,
            description: String(draft.description || ""),
          });

          const newDeal: Deal = {
            id: `deal-rss-${Date.now()}-${newlyImported.length}`,
            slug: finalSlug,
            title,
            description: String(draft.description || title).trim().slice(0, 220),
            highlights: draft.highlights || [],
            imageUrl: bestImage,
            category: rssCategory,
            originalPrice,
            dealPrice,
            discountPercent,
            priceHistory: [{ date: nowIso.slice(0, 10), price: dealPrice }],
            primaryStore: rssStore,
            primaryUrl: item.productUrl,
            collections: [],
              badge:
                discountPercent >= 50
                  ? "Lowest Price"
                  : discountPercent >= 35
                  ? "Hot Deal"
                  : undefined,
            status: "active",
            clicks: 0,
            reportCount: 0,
            createdAt: nowIso,
            updatedAt: nowIso,
          };

          db.deals.unshift(newDeal);
          newlyImported.push(newDeal);
        }
      }
    } catch {
      rssStatus = "error";
    }
  }

  // Persist rotating page cursor & last source so hourly cron alternates cleanly
  db.cuelinksNextPage = nextPage;
  if (activeSource === "cuelinks" || activeSource === "rss") {
    db.lastAutopilotSource = activeSource;
  }

  // 3) Telegram Anti-Spam + High-Demand-Only + Night Quiet Hours (11 PM - 8 AM IST)
  // Each Telegram channel (main + each niche channel) gets its own independent 12/24h cap!
  const quietHours = isTelegramQuietHoursIST(now);
  const postedLast24h = countTelegramPostsLast24h(db.deals, db.telegramCapResetAt);
  const remainingDailyBudget = Math.max(0, TELEGRAM_MAX_DAILY_POSTS - postedLast24h);
  const allowedTgPosts = quietHours ? 0 : Math.min(maxTgPosts, remainingDailyBudget);

  let telegramPosted = 0;
  let telegramSkippedLowQuality = 0;
  const nichePostedThisRun = new Set<string>();

  // Rank all unposted deals by HIGH DEMAND + Deal Score so hyped branded deals always win!
  const candidates = [
    ...newlyImported,
    ...db.deals.filter((d) => !newlyImported.some((n) => n.id === d.id)),
  ].sort(
    (a, b) =>
      computeTelegramDemandScore(b) +
      computeDealScore(b).score -
      (computeTelegramDemandScore(a) + computeDealScore(a).score)
  );

  for (const deal of candidates) {
    if (telegramPosted >= allowedTgPosts) break;
    const check = evaluateTelegramWorthiness(deal);
    if (!check.worthy) {
      if (newlyImported.some((n) => n.id === deal.id)) {
        telegramSkippedLowQuality++;
      }
      continue;
    }
    if (wasSimilarDealPostedRecently(deal.title, db)) {
      if (newlyImported.some((n) => n.id === deal.id)) {
        telegramSkippedLowQuality++;
      }
      continue;
    }

    const tg = await publishDealToTelegram(deal, db.settings);
    if (tg.ok) {
      deal.telegramPostedAt = nowIso;
      recordTelegramPostedTitle(db, deal.title, nowIso);
      const nicheKey = getNicheChannelKey(deal.category);
      if (nicheKey) {
        deal.nichePostedAt = nowIso;
        recordChannelPost(db, nicheKey, nowIso);
        nichePostedThisRun.add(nicheKey);
      }
      telegramPosted++;
    }
  }

  // 3a) Independent niche-channel posting (even if main @deal8in already hit 12/12 today!)
  if (!quietHours) {
    const nicheChannels = getConfiguredNicheChannels(db);
    for (const ch of nicheChannels) {
      if (nichePostedThisRun.has(ch.key)) continue;
      if (ch.posted24h >= ch.cap) continue;
      const nichePick = candidates.find((d) => {
        if (getNicheChannelKey(d.category) !== ch.key) return false;
        if (d.telegramPostedAt || d.nichePostedAt) return false;
        if (!evaluateTelegramWorthiness(d, { isNicheChannel: true }).worthy) return false;
        return !wasSimilarDealPostedRecently(d.title, db);
      });
      if (nichePick) {
        const res = await publishDealToSingleChannel(nichePick, ch.chatId, db.settings);
        if (res.ok) {
          nichePick.nichePostedAt = nowIso;
          recordTelegramPostedTitle(db, nichePick.title, nowIso);
          recordChannelPost(db, ch.key, nowIso);
          nichePostedThisRun.add(ch.key);
        }
      }
    }
  }

  // 3b) Sunday evening once-a-week "Top 5 Verified Drops" Telegram recap
  let weeklyRecapPosted = false;
  const recapKey = getWeeklyRecapKeyIST(now);
  if (recapKey && db.lastWeeklyRecapKey !== recapKey) {
    const recapRes = await publishWeeklyRecapToTelegram(db.deals, db.settings);
    if (recapRes.ok) {
      db.lastWeeklyRecapKey = recapKey;
      weeklyRecapPosted = true;
    }
  }

  // 3c) Optional Official Meta Graph API auto-posting (Facebook Page + Instagram Business)
  let instagramPosted = false;
  let facebookPosted = false;
  const metaCfg = getMetaConfig();
  if (!quietHours && metaCfg.accessToken) {
    if (
      metaCfg.igUserId &&
      countPostsLast24h(db.deals, "instagramPostedAt") < IG_MAX_DAILY_POSTS
    ) {
      const igCandidates = pickTopMetaCandidates(db.deals, "instagramPostedAt", 4);
      if (igCandidates.length >= 2) {
        const igRes = await publishCarouselToInstagram(igCandidates);
        if (igRes.ok) {
          for (const d of igCandidates) d.instagramPostedAt = nowIso;
          instagramPosted = true;
        }
      } else if (igCandidates.length === 1) {
        const igRes = await publishDealToInstagram(igCandidates[0]);
        if (igRes.ok) {
          igCandidates[0].instagramPostedAt = nowIso;
          instagramPosted = true;
        }
      }
    }
    if (
      metaCfg.fbPageId &&
      countPostsLast24h(db.deals, "facebookPostedAt") < FB_MAX_DAILY_POSTS
    ) {
      const fbDeal = pickBestMetaCandidate(db.deals, "facebookPostedAt");
      if (fbDeal) {
        const fbRes = await publishDealToFacebookPage(fbDeal);
        if (fbRes.ok) {
          fbDeal.facebookPostedAt = nowIso;
          facebookPosted = true;
        }
      }
    }
  }

  // 4) Self-heal any previously miscategorized deals (only when confident keyword match disagrees)
  let recategorizedCount = 0;
  for (const deal of db.deals) {
    const check = classifyCategoryWithConfidence(deal.title, deal.primaryStore, {
      url: deal.primaryUrl,
      description: deal.description,
    });
    if (check.confidence >= 8 && check.category !== deal.category) {
      deal.category = check.category;
      deal.updatedAt = nowIso;
      recategorizedCount++;
    }
  }

  // 5) Auto-sync smart collections (create when >=2 deals match, delete empty auto collections)
  const colSync = syncAutoCollections(db);

  const totalActiveDeals = db.deals.filter((d) => d.status === "active").length;
  const runLog: AutomationRunLog = {
    id: `run-${Date.now()}`,
    timestamp: nowIso,
    trigger: isAdmin && !isCronAuth ? "admin" : "cron",
    cuelinksStatus,
    importedCount: newlyImported.length,
    skippedIncomplete,
    telegramPosted,
    telegramSkippedLowQuality,
    expiredCount,
    removedCount,
    collectionsCreated: colSync.created,
    collectionsRemoved: colSync.removed,
    totalActiveDeals,
  };
  db.automationLogs = [runLog, ...(Array.isArray(db.automationLogs) ? db.automationLogs : [])].slice(0, 20);
  writeDb(db);

  return NextResponse.json({
    ok: true,
    timestamp: nowIso,
    cuelinksStatus,
    rssStatus,
    activeSource,
    nextAutopilotSource:
      activeSource === "cuelinks" ? "rss" : activeSource === "rss" ? "cuelinks" : "auto",
    pagesScanned,
    scannedFromPage: startPage,
    nextPage,
    importedCount: newlyImported.length,
    skippedIncomplete,
    telegramPosted,
    telegramSkippedLowQuality,
    telegramQuietHours: quietHours,
    weeklyRecapPosted,
    instagramPosted,
    facebookPosted,
    telegramDailyRemaining: Math.max(0, remainingDailyBudget - telegramPosted),
    expiredCount,
    removedCount,
    recategorizedCount,
    collectionsCreated: colSync.created,
    collectionsRemoved: colSync.removed,
    totalActiveDeals,
    runLog,
  });
  } finally {
    autopilotGlobal.__deal8AutopilotStartedAt = 0;
  }
}

export async function GET(req: NextRequest) {
  return runAutopilot(req);
}

export async function POST(req: NextRequest) {
  return runAutopilot(req);
}
