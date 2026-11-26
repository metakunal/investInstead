import { getBrowserApi } from "./browser";
import { SavedPurchase, StockQuoteData, UserSettings } from "./types";

const STORAGE_KEYS = {
  PIGGY_BANK: "wwd_piggy_bank",
  SETTINGS: "wwd_settings",
  STOCK_CACHE: "wwd_stock_cache",
} as const;

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export const DEFAULT_SETTINGS: UserSettings = {
  enabled: true,
  defaultFallbackTicker: "VOO",
};

export async function getSettings(): Promise<UserSettings> {
  const browser = getBrowserApi();
  const res = await browser.storage.local.get(STORAGE_KEYS.SETTINGS);
  const stored = res[STORAGE_KEYS.SETTINGS] as Partial<UserSettings> | undefined;
  return {
    ...DEFAULT_SETTINGS,
    ...(stored || {}),
  };
}

export async function updateSettings(
  patch: Partial<UserSettings>,
): Promise<UserSettings> {
  const browser = getBrowserApi();
  const current = await getSettings();
  const next = { ...current, ...patch };
  await browser.storage.local.set({ [STORAGE_KEYS.SETTINGS]: next });
  return next;
}

export async function getPiggyBank(): Promise<SavedPurchase[]> {
  const browser = getBrowserApi();
  const res = await browser.storage.local.get(STORAGE_KEYS.PIGGY_BANK);
  const items = res[STORAGE_KEYS.PIGGY_BANK];
  return Array.isArray(items) ? (items as SavedPurchase[]) : [];
}

export async function addSavedPurchase(
  entry: Omit<SavedPurchase, "id" | "savedAt">,
): Promise<SavedPurchase[]> {
  const browser = getBrowserApi();
  const items = await getPiggyBank();
  const newItem: SavedPurchase = {
    ...entry,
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
