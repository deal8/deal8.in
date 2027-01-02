export type StoreName =
  | "Amazon"
  | "Flipkart"
  | "Myntra"
  | "Ajio"
  | "Nykaa"
  | "D2C";

export type CategoryName =
  | "Tech & Gadgets"
  | "Audio"
  | "Fashion"
  | "Home & Kitchen"
  | "Beauty & Grooming"
  | "Fitness";

export type DealStatus = "active" | "out_of_stock" | "expired";

export type DealBadge =
  | "Lowest Price"
  | "Hot Deal"
  | "Flash Sale"
  | "Staff Pick";

export interface PricePoint {
  date: string;
  price: number;
}

export interface Deal {
  id: string;
  slug: string;
  title: string;
  description: string;
  highlights: string[];
  imageUrl: string;
  category: CategoryName;
  originalPrice: number;
  dealPrice: number;
  discountPercent: number;
  priceHistory?: PricePoint[];
  primaryStore: StoreName;
  primaryUrl: string;
  fallbackStore?: StoreName;
  fallbackUrl?: string;
  couponCode?: string;
  collections: string[];
  badge?: DealBadge;
  status: DealStatus;
  clicks: number;
  reportCount: number;
  telegramPostedAt?: string;
  nichePostedAt?: string;
  instagramPostedAt?: string;
  facebookPostedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Collection {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  accentColor: string;
  featured: boolean;
  autoManaged?: boolean;
}

export interface ClickLog {
  id: string;
  dealId: string;
  dealTitle: string;
  store: string;
  source?: string;
  timestamp: string;
  referrer?: string;
}

export interface DealReport {
  id: string;
  dealId: string;
  dealTitle: string;
  reason: "Expired" | "Price Changed" | "Out of Stock" | "Broken Link";
  timestamp: string;
  resolved: boolean;
}

export interface SiteSettings {
  siteName: string;
  amazonTag: string;
  cuelinksId: string;
  cuelinksApiKey?: string;
  earnkaroTag: string;
  telegramChannelUrl: string;
  telegramBotToken?: string;
  telegramChatId?: string;
  telegramFitnessChatId?: string;
  telegramTechChatId?: string;
  telegramFashionChatId?: string;
  telegramBeautyChatId?: string;
  telegramHomeChatId?: string;
  whatsappChannelUrl: string;
  contactEmail: string;
}

export interface Subscriber {
  id: string;
  contact: string;
  channel: "email" | "whatsapp";
  category: string;
  createdAt: string;
}

export type NoticeType = "info" | "warning" | "promo";

export interface RuesPrimeConfig {
  maintenanceEnabled: boolean;
  maintenanceMessage: string;
  latestVersion: string;
  forceUpdate: boolean;
  updateUrl: string;
  updateMessage: string;
  noticeEnabled: boolean;
  noticeTitle: string;
  noticeMessage: string;
  noticeType?: NoticeType;
  noticePopup?: boolean;
  themeMode?: string; // "auto" | "default" | festival theme id
  telegramUrl: string;
  whatsappUrl: string;
  firewallEnabled: boolean;
  crosshairEnabled: boolean;
  boosterEnabled: boolean;
  floatingEnabled: boolean;
  workspaceEnabled: boolean;
  updatedAt: string;
}

export interface RuesPrimeInstall {
  id: string;
  version: string;
  firstSeen: string;
  lastSeen: string;
}

export interface AutomationRunLog {
  id: string;
  timestamp: string;
  trigger: "admin" | "cron";
  cuelinksStatus: string;
  importedCount: number;
  skippedIncomplete: number;
  telegramPosted: number;
  telegramSkippedLowQuality: number;
  expiredCount: number;
  removedCount: number;
  collectionsCreated?: number;
  collectionsRemoved?: number;
  totalActiveDeals: number;
}

export interface DatabaseSchema {
  deals: Deal[];
  collections: Collection[];
  clicks: ClickLog[];
  reports: DealReport[];
  subscribers: Subscriber[];
  settings: SiteSettings;
  ruesPrime?: RuesPrimeConfig;
  ruesPrimeInstalls?: RuesPrimeInstall[];
  automationLogs?: AutomationRunLog[];
  cuelinksNextPage?: number;
  lastAutopilotSource?: "cuelinks" | "rss";
  lastWeeklyRecapKey?: string;
  recentTelegramTitles?: { title: string; postedAt: string }[];
  telegramCapResetAt?: string;
  telegramChannelPosts?: Record<string, string[]>;
}
