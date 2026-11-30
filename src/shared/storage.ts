import { getBrowserApi } from "./browser";
import { SavedPurchase, StockQuoteData, UserSettings } from "./types";

export const STORAGE_KEYS = {
  PIGGY_BANK: "wwd_piggy_bank",
  SETTINGS: "wwd_settings",
  STOCK_CACHE: "wwd_stock_cache",
} as const;

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const ALLOWED_FALLBACK_TICKERS = new Set(["VOO", "QQQ", "VTI"]);
const TRACKING_QUERY_PARAMS = new Set([
  "ref",
  "ref_",
  "tag",
  "fbclid",
  "gclid",
  "psc",
  "th",
]);

export const DEFAULT_SETTINGS: UserSettings = {
  enabled: true,
  defaultFallbackTicker: "VOO",
};

function sanitizeSettings(raw: Partial<UserSettings> | undefined): UserSettings {
  const candidateTicker =
    typeof raw?.defaultFallbackTicker === "string"
      ? raw.defaultFallbackTicker.trim().toUpperCase()
      : "";
  return {
    enabled: typeof raw?.enabled === "boolean" ? raw.enabled : DEFAULT_SETTINGS.enabled,
    defaultFallbackTicker: ALLOWED_FALLBACK_TICKERS.has(candidateTicker)
      ? candidateTicker
      : DEFAULT_SETTINGS.defaultFallbackTicker,
  };
}

function isValidSavedPurchase(item: unknown): item is SavedPurchase {
  if (!item || typeof item !== "object") return false;
  const candidate = item as Partial<SavedPurchase>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    typeof candidate.title === "string" &&
    typeof candidate.price === "number" &&
    Number.isFinite(candidate.price) &&
    candidate.price > 0 &&
    typeof candidate.currency === "string" &&
    typeof candidate.ticker === "string" &&
    typeof candidate.fractionalShares === "number" &&
    Number.isFinite(candidate.fractionalShares) &&
    typeof candidate.projected10Y === "number" &&
    Number.isFinite(candidate.projected10Y)
  );
}

/**
 * Normalizes a product URL by stripping hashes and common affiliate/tracking parameters
 * so duplicate-save checks survive tracking tags on reload.
 */
export function normalizeProductUrl(rawUrl: string): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    parsed.hash = "";
    for (const key of Array.from(parsed.searchParams.keys())) {
      const lower = key.toLowerCase();
      if (lower.startsWith("utm_") || TRACKING_QUERY_PARAMS.has(lower)) {
        parsed.searchParams.delete(key);
      }
    }
    parsed.searchParams.sort();
    return parsed.toString();
  } catch {
    return trimmed;
  }
}

export function isPurchaseSaved(
  items: SavedPurchase[],
  candidate: { url: string; price: number; ticker: string },
): boolean {
  const normalizedUrl = normalizeProductUrl(candidate.url);
  const ticker = (candidate.ticker || "").trim().toUpperCase();
  if (!normalizedUrl || !ticker || !Number.isFinite(candidate.price)) {
    return false;
  }
  return items.some(
    (item) =>
      normalizeProductUrl(item.url) === normalizedUrl &&
      item.ticker.trim().toUpperCase() === ticker &&
      Math.abs(item.price - candidate.price) < 0.01,
  );
}

export async function getSettings(): Promise<UserSettings> {
  const browser = getBrowserApi();
  const res = await browser.storage.local.get(STORAGE_KEYS.SETTINGS);
  const stored = res[STORAGE_KEYS.SETTINGS] as Partial<UserSettings> | undefined;
  return sanitizeSettings(stored);
}

export async function updateSettings(
  patch: Partial<UserSettings>,
): Promise<UserSettings> {
  const browser = getBrowserApi();
  const current = await getSettings();
  const next = sanitizeSettings({ ...current, ...patch });
  await browser.storage.local.set({ [STORAGE_KEYS.SETTINGS]: next });
  return next;
}

export async function getPiggyBank(): Promise<SavedPurchase[]> {
  const browser = getBrowserApi();
  const res = await browser.storage.local.get(STORAGE_KEYS.PIGGY_BANK);
  const items = res[STORAGE_KEYS.PIGGY_BANK];
  return Array.isArray(items) ? items.filter(isValidSavedPurchase) : [];
}

export async function addSavedPurchase(
  entry: Omit<SavedPurchase, "id" | "savedAt">,
): Promise<SavedPurchase[]> {
  if (
    !Number.isFinite(entry.price) ||
    entry.price <= 0 ||
    !Number.isFinite(entry.projected10Y) ||
    entry.projected10Y < 0 ||
    !Number.isFinite(entry.fractionalShares) ||
    entry.fractionalShares < 0
  ) {
    throw new Error("Invalid purchase metrics");
  }

  const browser = getBrowserApi();
  const items = await getPiggyBank();

  // Prevent accidental duplicate entries from double-clicks or page reloads.
  if (
    isPurchaseSaved(items, {
      url: entry.url,
      price: entry.price,
      ticker: entry.ticker,
    })
  ) {
    return items;
  }

  const sanitizedTitle = entry.title.trim() || "Untitled item";
  const sanitizedCurrency = (entry.currency || "USD").trim().toUpperCase() || "USD";
  const sanitizedTicker = (entry.ticker || "VOO").trim().toUpperCase() || "VOO";

  const newItem: SavedPurchase = {
    ...entry,
    title: sanitizedTitle,
    currency: sanitizedCurrency,
    ticker: sanitizedTicker,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    savedAt: Date.now(),
  };
  const updated = [newItem, ...items].slice(0, 200);
  await browser.storage.local.set({ [STORAGE_KEYS.PIGGY_BANK]: updated });
  return updated;
}

export async function removeSavedPurchase(id: string): Promise<SavedPurchase[]> {
  const browser = getBrowserApi();
  const items = await getPiggyBank();
  const updated = items.filter((item) => item.id !== id);
  await browser.storage.local.set({ [STORAGE_KEYS.PIGGY_BANK]: updated });
  return updated;
}

export async function clearPiggyBank(): Promise<SavedPurchase[]> {
  const browser = getBrowserApi();
  await browser.storage.local.set({ [STORAGE_KEYS.PIGGY_BANK]: [] });
  return [];
}

export async function getCachedStock(
  ticker: string,
): Promise<StockQuoteData | null> {
  const browser = getBrowserApi();
  const res = await browser.storage.local.get(STORAGE_KEYS.STOCK_CACHE);
  const cache = (res[STORAGE_KEYS.STOCK_CACHE] || {}) as Record<
    string,
    StockQuoteData
  >;
  const hit = cache[ticker.toUpperCase()];
  if (!hit) return null;
  if (Date.now() - hit.fetchedAt > CACHE_TTL_MS) return null;
  return hit;
}

export async function setCachedStock(data: StockQuoteData): Promise<void> {
  const browser = getBrowserApi();
  const res = await browser.storage.local.get(STORAGE_KEYS.STOCK_CACHE);
  const cache = (res[STORAGE_KEYS.STOCK_CACHE] || {}) as Record<
    string,
    StockQuoteData
  >;
  cache[data.ticker.toUpperCase()] = data;
  await browser.storage.local.set({ [STORAGE_KEYS.STOCK_CACHE]: cache });
}
