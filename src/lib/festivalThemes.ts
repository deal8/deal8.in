export type FestivalThemeId =
  | "default"
  | "new_year"
  | "republic_day"
  | "lunar_new_year"
  | "valentines"
  | "holi"
  | "st_patricks"
  | "eid"
  | "easter"
  | "us_independence"
  | "india_independence"
  | "navratri"
  | "halloween"
  | "diwali"
  | "thanksgiving"
  | "christmas";

export type ThemeMode = "auto" | FestivalThemeId;

export interface FestivalThemeMeta {
  id: FestivalThemeId;
  name: string;
  badge: string;
  greeting: string;
  primaryColor: string; // hex #RRGGBB
  secondaryColor: string;
  bgTopColor: string;
  bgBottomColor: string;
  icon: string; // key mapped in Flutter
  scheduleLabel: string;
}

export const FESTIVAL_THEMES: Record<FestivalThemeId, FestivalThemeMeta> = {
  default: {
    id: "default",
    name: "Rues Prime",
    badge: "PRIME EDITION",
    greeting: "",
    primaryColor: "#F5C518",
    secondaryColor: "#38BDF8",
    bgTopColor: "#0E1117",
    bgBottomColor: "#080A0D",
    icon: "shield",
    scheduleLabel: "Default (non-festival days)",
  },
  new_year: {
    id: "new_year",
    name: "New Year",
    badge: "HAPPY NEW YEAR",
    greeting: "Wishing you a lag-free & victorious New Year!",
    primaryColor: "#FFD54F",
    secondaryColor: "#22D3EE",
    bgTopColor: "#141626",
    bgBottomColor: "#080910",
    icon: "celebration",
    scheduleLabel: "Dec 30 – Jan 2",
  },
  republic_day: {
    id: "republic_day",
    name: "Republic Day",
    badge: "REPUBLIC DAY",
    greeting: "Happy Republic Day! Proud to game together.",
    primaryColor: "#FF9933",
    secondaryColor: "#16A34A",
    bgTopColor: "#17120D",
    bgBottomColor: "#080B09",
    icon: "flag",
    scheduleLabel: "Jan 25 – Jan 27",
  },
  lunar_new_year: {
    id: "lunar_new_year",
    name: "Lunar New Year",
    badge: "LUNAR NEW YEAR",
    greeting: "Prosperity, luck & high FPS all year long!",
    primaryColor: "#EF4444",
    secondaryColor: "#FBBF24",
    bgTopColor: "#1B0D0E",
    bgBottomColor: "#090707",
    icon: "sparkles",
    scheduleLabel: "Lunar New Year (±1 day)",
  },
  valentines: {
    id: "valentines",
    name: "Valentine's Day",
    badge: "VALENTINE EDITION",
    greeting: "Squad goals & smooth clutches this Valentine's!",
    primaryColor: "#F43F5E",
    secondaryColor: "#FB7185",
    bgTopColor: "#1A0D13",
    bgBottomColor: "#0A0709",
    icon: "favorite",
    scheduleLabel: "Feb 13 – Feb 15",
  },
  holi: {
    id: "holi",
    name: "Holi",
    badge: "HAPPY HOLI",
    greeting: "Wishing you a colorful & joyful Holi!",
    primaryColor: "#EC4899",
    secondaryColor: "#06B6D4",
    bgTopColor: "#190E1D",
    bgBottomColor: "#080C12",
    icon: "palette",
    scheduleLabel: "Holi (±1 day)",
  },
  st_patricks: {
    id: "st_patricks",
    name: "St. Patrick's Day",
    badge: "LUCKY EDITION",
    greeting: "May good luck follow every match!",
    primaryColor: "#10B981",
    secondaryColor: "#FACC15",
    bgTopColor: "#0B1914",
    bgBottomColor: "#070C0A",
    icon: "eco",
    scheduleLabel: "Mar 16 – Mar 18",
  },
  eid: {
    id: "eid",
    name: "Eid Mubarak",
    badge: "EID MUBARAK",
    greeting: "Wishing peace, joy & blessings this Eid!",
    primaryColor: "#10B981",
    secondaryColor: "#F5C518",
    bgTopColor: "#0C1814",
    bgBottomColor: "#070A09",
    icon: "moon",
    scheduleLabel: "Eid al-Fitr & Eid al-Adha (±1 day)",
  },
  easter: {
    id: "easter",
    name: "Easter",
    badge: "HAPPY EASTER",
    greeting: "Warm wishes for a bright & happy Easter!",
    primaryColor: "#A78BFA",
    secondaryColor: "#34D399",
    bgTopColor: "#13101E",
    bgBottomColor: "#08090E",
    icon: "wb_sunny",
    scheduleLabel: "Easter (±1 day)",
  },
  us_independence: {
    id: "us_independence",
    name: "4th of July",
    badge: "INDEPENDENCE DAY",
    greeting: "Happy 4th of July! Enjoy the holiday matches.",
    primaryColor: "#3B82F6",
    secondaryColor: "#EF4444",
    bgTopColor: "#0F1322",
    bgBottomColor: "#08090E",
    icon: "star",
    scheduleLabel: "Jul 3 – Jul 5",
  },
  india_independence: {
    id: "india_independence",
    name: "Independence Day",
    badge: "15 AUGUST SPECIAL",
    greeting: "Happy Independence Day! Jai Hind.",
    primaryColor: "#FF9933",
    secondaryColor: "#22C55E",
    bgTopColor: "#18120B",
    bgBottomColor: "#080C09",
    icon: "flag",
    scheduleLabel: "Aug 14 – Aug 16",
  },
  navratri: {
    id: "navratri",
    name: "Navratri / Dussehra",
    badge: "FESTIVE SPECIAL",
    greeting: "Wishing you victory, strength & celebration!",
    primaryColor: "#F59E0B",
    secondaryColor: "#F43F5E",
    bgTopColor: "#1B120C",
    bgBottomColor: "#0A0708",
    icon: "flame",
    scheduleLabel: "Dussehra (±1 day)",
  },
  halloween: {
    id: "halloween",
    name: "Halloween",
    badge: "SPOOKY NIGHT",
    greeting: "Happy Halloween! Ready for spooky clutches?",
    primaryColor: "#F97316",
    secondaryColor: "#A855F7",
    bgTopColor: "#18100A",
    bgBottomColor: "#0B0711",
    icon: "nightlight",
    scheduleLabel: "Oct 30 – Nov 1",
  },
  diwali: {
    id: "diwali",
    name: "Diwali",
    badge: "HAPPY DIWALI",
    greeting: "May the festival of lights brighten your wins!",
    primaryColor: "#FBBF24",
    secondaryColor: "#F97316",
    bgTopColor: "#1C1409",
    bgBottomColor: "#0A0806",
    icon: "flare",
    scheduleLabel: "Diwali (±2 days)",
  },
  thanksgiving: {
    id: "thanksgiving",
    name: "Thanksgiving",
    badge: "HAPPY THANKSGIVING",
    greeting: "Grateful for the Rues Prime community!",
    primaryColor: "#D97706",
    secondaryColor: "#EA580C",
    bgTopColor: "#19110A",
    bgBottomColor: "#0A0706",
    icon: "eco",
    scheduleLabel: "4th Thu of Nov (±1 day)",
  },
  christmas: {
    id: "christmas",
    name: "Christmas",
    badge: "MERRY CHRISTMAS",
    greeting: "Merry Christmas & happy holidays from Rues Prime!",
    primaryColor: "#EF4444",
    secondaryColor: "#22C55E",
    bgTopColor: "#190E10",
    bgBottomColor: "#070D09",
    icon: "park",
    scheduleLabel: "Dec 24 – Dec 26",
  },
};

export const FESTIVAL_THEME_LIST: FestivalThemeMeta[] =
  Object.values(FESTIVAL_THEMES);

// Multi-year moving festival dates (YYYY-MM-DD, centered date)
const MOVING_DATES: Record<string, { theme: FestivalThemeId; before: number; after: number }[]> = {
  // Lunar New Year
  "2025-01-29": [{ theme: "lunar_new_year", before: 1, after: 1 }],
  "2026-02-17": [{ theme: "lunar_new_year", before: 1, after: 1 }],
  "2027-02-06": [{ theme: "lunar_new_year", before: 1, after: 1 }],
  "2028-01-26": [{ theme: "lunar_new_year", before: 1, after: 1 }],
  "2029-02-13": [{ theme: "lunar_new_year", before: 1, after: 1 }],
  "2030-02-03": [{ theme: "lunar_new_year", before: 1, after: 1 }],
  // Holi (India)
  "2025-03-14": [{ theme: "holi", before: 1, after: 1 }],
  "2026-03-04": [{ theme: "holi", before: 1, after: 1 }],
  "2027-03-22": [{ theme: "holi", before: 1, after: 1 }],
  "2028-03-11": [{ theme: "holi", before: 1, after: 1 }],
  "2029-03-01": [{ theme: "holi", before: 1, after: 1 }],
  "2030-03-20": [{ theme: "holi", before: 1, after: 1 }],
  // Eid al-Fitr
  "2025-03-31": [{ theme: "eid", before: 1, after: 1 }],
  "2026-03-20": [{ theme: "eid", before: 1, after: 1 }],
  "2027-03-10": [{ theme: "eid", before: 1, after: 1 }],
  "2028-02-27": [{ theme: "eid", before: 1, after: 1 }],
  "2029-02-15": [{ theme: "eid", before: 1, after: 1 }],
  "2030-02-05": [{ theme: "eid", before: 1, after: 1 }],
  // Eid al-Adha
  "2025-06-07": [{ theme: "eid", before: 1, after: 1 }],
  "2026-05-27": [{ theme: "eid", before: 1, after: 1 }],
  "2027-05-16": [{ theme: "eid", before: 1, after: 1 }],
  "2028-05-05": [{ theme: "eid", before: 1, after: 1 }],
  "2029-04-24": [{ theme: "eid", before: 1, after: 1 }],
  "2030-04-13": [{ theme: "eid", before: 1, after: 1 }],
  // Easter
  "2025-04-20": [{ theme: "easter", before: 1, after: 1 }],
  "2026-04-05": [{ theme: "easter", before: 1, after: 1 }],
  "2027-03-28": [{ theme: "easter", before: 1, after: 1 }],
  "2028-04-16": [{ theme: "easter", before: 1, after: 1 }],
  "2029-04-01": [{ theme: "easter", before: 1, after: 1 }],
  "2030-04-21": [{ theme: "easter", before: 1, after: 1 }],
  // Dussehra / Navratri
  "2025-10-02": [{ theme: "navratri", before: 1, after: 1 }],
  "2026-10-20": [{ theme: "navratri", before: 1, after: 1 }],
  "2027-10-09": [{ theme: "navratri", before: 1, after: 1 }],
  "2028-09-27": [{ theme: "navratri", before: 1, after: 1 }],
  "2029-10-16": [{ theme: "navratri", before: 1, after: 1 }],
  "2030-10-06": [{ theme: "navratri", before: 1, after: 1 }],
  // Diwali (India)
  "2025-10-20": [{ theme: "diwali", before: 2, after: 2 }],
  "2026-11-08": [{ theme: "diwali", before: 2, after: 2 }],
  "2027-10-29": [{ theme: "diwali", before: 2, after: 2 }],
  "2028-10-17": [{ theme: "diwali", before: 2, after: 2 }],
  "2029-11-05": [{ theme: "diwali", before: 2, after: 2 }],
  "2030-10-26": [{ theme: "diwali", before: 2, after: 2 }],
};

/** Returns current date parts in IST (Asia/Kolkata, UTC+5:30). */
export function getIstDateParts(now = new Date()): {
  year: number;
  month: number;
  day: number;
  dateStr: string;
} {
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  const ist = new Date(istMs);
  const year = ist.getUTCFullYear();
  const month = ist.getUTCMonth() + 1;
  const day = ist.getUTCDate();
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return { year, month, day, dateStr: `${year}-${mm}-${dd}` };
}

function getThanksgivingDay(year: number): number {
  // 4th Thursday of November
  const firstNov = new Date(Date.UTC(year, 10, 1));
  const firstDayOfWeek = firstNov.getUTCDay(); // 0=Sun..4=Thu..6=Sat
  const offsetToThu = (4 - firstDayOfWeek + 7) % 7;
  return 1 + offsetToThu + 21;
}

/** Detects active festival theme from authoritative server date (IST). */
export function detectFestivalTheme(now = new Date()): FestivalThemeId {
  const { year, month, day, dateStr } = getIstDateParts(now);

  // 1. Check fixed-date global / India / US windows
  if ((month === 12 && day >= 30) || (month === 1 && day <= 2)) {
    return "new_year";
  }
  if (month === 12 && day >= 24 && day <= 26) {
    return "christmas";
  }
  if ((month === 10 && day >= 30) || (month === 11 && day === 1)) {
    return "halloween";
  }
  if (month === 1 && day >= 25 && day <= 27) {
    return "republic_day";
  }
  if (month === 2 && day >= 13 && day <= 15) {
    return "valentines";
  }
  if (month === 3 && day >= 16 && day <= 18) {
    return "st_patricks";
  }
  if (month === 7 && day >= 3 && day <= 5) {
    return "us_independence";
  }
  if (month === 8 && day >= 14 && day <= 16) {
    return "india_independence";
  }

  // 2. Dynamic US Thanksgiving (4th Thu of Nov ±1 day)
  if (month === 11) {
    const tg = getThanksgivingDay(year);
    if (day >= tg - 1 && day <= tg + 1) {
      return "thanksgiving";
    }
  }

  // 3. Check multi-year moving festival dates
  const currentUtc = Date.UTC(year, month - 1, day);
  const oneDay = 24 * 60 * 60 * 1000;
  for (const [iso, entries] of Object.entries(MOVING_DATES)) {
    const [y, m, d] = iso.split("-").map(Number);
    const targetUtc = Date.UTC(y, m - 1, d);
    const diffDays = Math.round((currentUtc - targetUtc) / oneDay);
    for (const entry of entries) {
      if (diffDays >= -entry.before && diffDays <= entry.after) {
        return entry.theme;
      }
    }
  }

  // Also ensure any exact date lookup fallback isn't missed
  void dateStr;
  return "default";
}

export function resolveActiveTheme(
  mode: ThemeMode | undefined,
  now = new Date()
): FestivalThemeMeta {
  if (mode && mode !== "auto" && mode in FESTIVAL_THEMES) {
    return FESTIVAL_THEMES[mode as FestivalThemeId];
  }
  const detected = detectFestivalTheme(now);
  return FESTIVAL_THEMES[detected] ?? FESTIVAL_THEMES.default;
}
