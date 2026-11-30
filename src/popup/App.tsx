import React, { useCallback, useEffect, useId, useState } from "react";
import {
  AlertCircle,
  ExternalLink,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { getBrowserApi } from "../shared/browser";
import {
  formatCurrency,
  formatShares,
  summarizePiggyBankByCurrency,
} from "../shared/finance";
import {
  ExtensionResponse,
  SavedPurchase,
  UserSettings,
} from "../shared/types";

const FALLBACK_TICKER_OPTIONS = [
  { ticker: "VOO", label: "VOO (S&P 500)" },
  { ticker: "QQQ", label: "QQQ (Nasdaq 100)" },
  { ticker: "VTI", label: "VTI (Total Market)" },
];

const BENCHMARK_TICKERS = new Set(["VOO", "QQQ", "VTI"]);

function getSafeHttpUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

function formatSavedDate(timestamp: number): string {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return "";
  const now = new Date();
  const date = new Date(timestamp);
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const startOfDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

export const App: React.FC = () => {
  const [items, setItems] = useState<SavedPurchase[]>([]);
  const [settings, setSettings] = useState<UserSettings>({
    enabled: true,
    defaultFallbackTicker: "VOO",
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [updatingSettings, setUpdatingSettings] = useState(false);
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);
  const [lastRemoved, setLastRemoved] = useState<SavedPurchase | null>(null);
  const [undoingRemove, setUndoingRemove] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const fallbackSelectId = useId();

  const browser = getBrowserApi();

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [piggyRes, settingsRes] = (await Promise.all([
        browser.runtime.sendMessage({ type: "GET_PIGGY_BANK" }),
        browser.runtime.sendMessage({ type: "GET_SETTINGS" }),
      ])) as [
        ExtensionResponse<SavedPurchase[]>,
        ExtensionResponse<UserSettings>,
      ];

      if (!piggyRes?.ok || !Array.isArray(piggyRes.data)) {
        throw new Error(piggyRes?.error || "Could not load saved purchases.");
      }
      setItems(piggyRes.data);

      if (settingsRes?.ok && settingsRes.data) {
        setSettings(settingsRes.data);
      } else if (settingsRes && !settingsRes.ok) {
        setActionError(settingsRes.error || "Could not load settings.");
      }
    } catch (err) {
      setLoadError(
        err instanceof Error && err.message
          ? err.message
          : "Unable to reach Piggy Bank storage.",
      );
    } finally {
      setLoading(false);
    }
  }, [browser]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleToggleEnabled = async () => {
    if (updatingSettings) return;
    const prevSettings = settings;
    const nextEnabled = !settings.enabled;
    setUpdatingSettings(true);
    setActionError(null);
    setSettings((prev) => ({ ...prev, enabled: nextEnabled }));
    try {
      const res = (await browser.runtime.sendMessage({
        type: "UPDATE_SETTINGS",
        payload: { enabled: nextEnabled },
      })) as ExtensionResponse<UserSettings>;
      if (!res?.ok || !res.data) {
        throw new Error(res?.error || "Failed to update extension status.");
      }
      setSettings(res.data);
    } catch (err) {
      setSettings(prevSettings);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to update extension status.",
      );
    } finally {
      setUpdatingSettings(false);
    }
  };

  const handleChangeFallback = async (ticker: string) => {
    if (updatingSettings) return;
    const prevSettings = settings;
    setUpdatingSettings(true);
    setActionError(null);
    setSettings((prev) => ({ ...prev, defaultFallbackTicker: ticker }));
    try {
      const res = (await browser.runtime.sendMessage({
        type: "UPDATE_SETTINGS",
        payload: { defaultFallbackTicker: ticker },
      })) as ExtensionResponse<UserSettings>;
      if (!res?.ok || !res.data) {
        throw new Error(res?.error || "Failed to update benchmark ETF.");
      }
      setSettings(res.data);
    } catch (err) {
      setSettings(prevSettings);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to update benchmark ETF.",
      );
    } finally {
      setUpdatingSettings(false);
    }
  };

  const handleRemove = async (id: string) => {
    if (pendingRemoveId === id || clearing) return;
    const removedItem = items.find((item) => item.id === id) ?? null;
    setPendingRemoveId(id);
    setActionError(null);
    try {
      const res = (await browser.runtime.sendMessage({
        type: "REMOVE_SAVED_ITEM",
        payload: { id },
      })) as ExtensionResponse<SavedPurchase[]>;
      if (!res?.ok || !Array.isArray(res.data)) {
        throw new Error(res?.error || "Failed to remove item.");
      }
      setItems(res.data);
      setLastRemoved(removedItem);
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to remove item.",
      );
    } finally {
      setPendingRemoveId(null);
    }
  };

  const handleUndoRemove = async () => {
    if (!lastRemoved || undoingRemove) return;
    setUndoingRemove(true);
    setActionError(null);
    try {
      const res = (await browser.runtime.sendMessage({
        type: "SAVE_TO_PIGGY_BANK",
        payload: {
          title: lastRemoved.title,
          price: lastRemoved.price,
          currency: lastRemoved.currency,
          ticker: lastRemoved.ticker,
          companyName: lastRemoved.companyName,
          fractionalShares: lastRemoved.fractionalShares,
          projected10Y: lastRemoved.projected10Y,
          url: lastRemoved.url,
        },
      })) as ExtensionResponse<SavedPurchase[]>;
      if (!res?.ok || !Array.isArray(res.data)) {
        throw new Error(res?.error || "Failed to restore item.");
      }
      setItems(res.data);
      setLastRemoved(null);
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to restore item.",
      );
    } finally {
      setUndoingRemove(false);
    }
  };

  const handleClear = async () => {
    if (clearing) return;
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setClearing(true);
    setActionError(null);
    try {
      const res = (await browser.runtime.sendMessage({
        type: "CLEAR_PIGGY_BANK",
      })) as ExtensionResponse<SavedPurchase[]>;
      if (!res?.ok || !Array.isArray(res.data)) {
        throw new Error(res?.error || "Failed to clear Piggy Bank.");
      }
      setItems(res.data);
      setLastRemoved(null);
      setConfirmClear(false);
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : "Failed to clear Piggy Bank.",
      );
    } finally {
      setClearing(false);
    }
  };

  const currencySummaries = summarizePiggyBankByCurrency(items);
  const primarySummary = currencySummaries[0] ?? {
    currency: "USD",
    totalSaved: 0,
    totalProjected10Y: 0,
    itemCount: 0,
    multiplier: 0,
  };
  const hasMultipleCurrencies = currencySummaries.length > 1;

  return (
    <div className="flex min-h-[460px] max-h-[580px] w-[380px] flex-col overflow-hidden bg-[#f4f5f0] text-[#131815]">
      {/* Carbon Header Bar */}
      <header className="flex shrink-0 items-center justify-between bg-[#131815] px-4 py-3 text-[#f4f5f0]">
        <div className="flex items-center gap-2.5">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-7 w-7 shrink-0 rounded-[3px] border border-[#2f3932] bg-[#1d2420] p-1"
          >
            <rect x="3" y="13" width="4" height="7" fill="#f4f5f0" />
            <rect x="10" y="9" width="4" height="11" fill="#f4f5f0" />
            <rect x="17" y="4" width="4" height="16" fill="#86efac" />
          </svg>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-[#f4f5f0]">
              Invest Instead
            </h1>
            <p className="text-xs text-[#c2c9c2]">Piggy Bank Ledger</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleEnabled}
          disabled={updatingSettings}
          aria-pressed={settings.enabled}
          aria-label={
            settings.enabled
              ? "Pause Invest Instead on shopping sites"
              : "Resume Invest Instead on shopping sites"
          }
          title={
            settings.enabled
              ? "Pause Invest Instead on shopping sites"
              : "Resume Invest Instead on shopping sites"
          }
          className={`inline-flex items-center gap-1.5 rounded-[2px] px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#86efac] cursor-pointer disabled:opacity-60 ${
            settings.enabled
              ? "bg-[#0d5c3d] text-white hover:bg-[#09442d]"
              : "border border-[#5b655e] bg-[#262e29] text-[#e5e9e2] hover:text-white"
          }`}
        >
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${
              settings.enabled ? "bg-[#86efac]" : "bg-[#9aa396]"
            }`}
          />
          {settings.enabled ? "Active" : "Paused"}
        </button>
      </header>

      {/* 2-Column Fare Summary Rail */}
      <section className="shrink-0 border-b border-[#c8cfc4] bg-[#eaede6]">
        <div className="grid grid-cols-2 tabular-nums">
          <div className="px-4 py-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#444d46]">
              Skipped Spend
              {hasMultipleCurrencies ? ` (${primarySummary.currency})` : ""}
            </div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight text-[#131815]">
              {formatCurrency(
                primarySummary.totalSaved,
                primarySummary.currency,
              )}
            </div>
            <div className="mt-0.5 text-xs text-[#444d46]">
              {items.length} {items.length === 1 ? "item" : "items"} logged
            </div>
          </div>

          <div className="border-l border-[#c8cfc4] bg-[#e8efe9] px-4 py-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#0d5c3d]">
              10-Year Value
            </div>
            <div className="mt-1 text-2xl font-extrabold tracking-tight text-[#0d5c3d]">
              {formatCurrency(
                primarySummary.totalProjected10Y,
                primarySummary.currency,
              )}
            </div>
            <div className="mt-0.5 text-xs font-semibold text-[#0d5c3d]">
              {primarySummary.multiplier > 0
                ? `${primarySummary.multiplier.toFixed(1)}x projected`
                : "No entries yet"}
            </div>
          </div>
        </div>

        {hasMultipleCurrencies && (
          <div className="flex flex-wrap gap-1.5 border-t border-[#c8cfc4] bg-[#f4f5f0] px-4 py-2 tabular-nums">
            {currencySummaries.map((summary) => (
              <span
                key={summary.currency}
                className="inline-flex items-center gap-1 rounded-[2px] border border-[#c8cfc4] bg-[#eaede6] px-2 py-0.5 text-xs text-[#131815]"
              >
                <strong className="font-bold">{summary.currency}</strong>
                <span>{formatCurrency(summary.totalSaved, summary.currency)}</span>
                <span aria-hidden="true" className="text-[#444d46]">
                  →
                </span>
                <span className="font-bold text-[#0d5c3d]">
                  {formatCurrency(summary.totalProjected10Y, summary.currency)}
                </span>
              </span>
            ))}
          </div>
        )}
      </section>

      {actionError && (
        <div
          role="alert"
          className="flex shrink-0 items-center justify-between gap-2 border-b border-[#991b1b]/30 bg-[#fef2f2] px-4 py-2 text-xs text-[#991b1b]"
        >
          <span className="flex min-w-0 items-center gap-1.5 font-medium">
            <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{actionError}</span>
          </span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Dismiss error message"
            className="shrink-0 rounded-[2px] p-1.5 text-[#991b1b] hover:bg-[#fee2e2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#991b1b] cursor-pointer"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {lastRemoved && !actionError && (
        <div
          role="status"
          className="flex shrink-0 items-center justify-between gap-2 border-b border-[#c8cfc4] bg-[#eaede6] px-4 py-1.5 text-xs text-[#131815]"
        >
          <span className="min-w-0 truncate">
            Removed <strong>{lastRemoved.title}</strong>
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleUndoRemove()}
              disabled={undoingRemove}
              className="rounded-[2px] px-2 py-1 text-xs font-bold text-[#0d5c3d] hover:bg-[#dfe4da] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] cursor-pointer disabled:opacity-50"
            >
              {undoingRemove ? "Restoring..." : "Undo"}
            </button>
            <button
              type="button"
              onClick={() => setLastRemoved(null)}
              aria-label="Dismiss undo notice"
              className="rounded-[2px] p-1.5 text-[#444d46] hover:bg-[#dfe4da] hover:text-[#131815] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] cursor-pointer"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Ruled Skipped-Purchases Feed */}
      <section className="min-h-0 flex-1 overflow-y-auto bg-[#f4f5f0]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#c8cfc4] bg-[#f4f5f0] px-4 py-2">
          <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#444d46]">
            Ledger Entries
          </h2>
          {items.length > 0 && (
            <div className="flex items-center gap-1.5">
              {confirmClear && (
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  disabled={clearing}
                  className="rounded-[2px] px-2 py-1 text-xs font-medium text-[#444d46] hover:bg-[#eaede6] hover:text-[#131815] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="button"
                onClick={handleClear}
                disabled={clearing}
                className="rounded-[2px] px-2 py-1 text-xs font-semibold text-[#444d46] hover:bg-[#fef2f2] hover:text-[#991b1b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#991b1b] cursor-pointer disabled:opacity-50"
              >
                {clearing
                  ? "Clearing..."
                  : confirmClear
                    ? `Delete all ${items.length}`
                    : "Clear all"}
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-[#444d46]">
            Loading Piggy Bank...
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="m-4 rounded-[4px] border border-[#991b1b]/40 bg-[#fef2f2] p-4 text-center"
          >
            <AlertCircle
              aria-hidden="true"
              className="mx-auto h-5 w-5 text-[#991b1b]"
            />
            <p className="mt-2 text-xs font-semibold text-[#991b1b]">
              {loadError}
            </p>
            <p className="mt-1 text-xs text-[#7f1d1d]">
              Try reloading or reopening the extension popup.
            </p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-[3px] border border-[#131815] bg-[#f4f5f0] px-3 py-1.5 text-xs font-bold text-[#131815] hover:bg-[#eaede6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] cursor-pointer"
            >
              <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="m-4 rounded-[4px] border border-dashed border-[#9aa396] bg-[#eaede6]/60 p-5 text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-[#131815]">
              No skipped purchases yet
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#444d46]">
              Browse Amazon, Apple, Nike, or any online store, open the Invest
              Instead tag beside a price, and select{" "}
              <strong className="font-semibold text-[#0d5c3d]">
                Skip Purchase & Save
              </strong>
              .
            </p>
            <p className="mt-2 text-xs text-[#444d46]">
              Stored locally on your browser — no account or server.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#c8cfc4] px-4">
            {items.map((item) => {
              const safeUrl = getSafeHttpUrl(item.url);
              const savedDate = formatSavedDate(item.savedAt);
              const isBenchmark = BENCHMARK_TICKERS.has(
                item.ticker.toUpperCase(),
              );
              return (
                <li
                  key={item.id}
                  className="py-2.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-baseline gap-2">
                      <span
                        className={`w-[50px] shrink-0 rounded-[2px] py-0.5 text-center text-[11px] font-bold tracking-wider text-white ${
                          isBenchmark ? "bg-[#1d4ed8]" : "bg-[#131815]"
                        }`}
                      >
                        {item.ticker}
                      </span>
                      <p
                        title={item.title}
                        className="min-w-0 flex-1 truncate text-xs font-semibold text-[#131815]"
                      >
                        {item.title}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-[#131815] tabular-nums">
                      {formatCurrency(item.price, item.currency)}
                    </span>
                  </div>

                  <div className="mt-1 flex items-center justify-between gap-2 pl-[58px]">
                    <p className="min-w-0 truncate text-xs text-[#444d46] tabular-nums">
                      {formatShares(item.fractionalShares)} sh
                      {savedDate ? ` · ${savedDate}` : ""}
                    </p>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="text-xs font-bold text-[#0d5c3d] tabular-nums">
                        → {formatCurrency(item.projected10Y, item.currency)}
                      </span>
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Visit ${item.title} store page (opens new tab)`}
                          title={`Visit ${item.title} store page (opens new tab)`}
                          className="rounded-[2px] p-1.5 text-[#444d46] hover:bg-[#eaede6] hover:text-[#131815] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8]"
                        >
                          <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemove(item.id)}
                        disabled={pendingRemoveId === item.id || clearing}
                        aria-label={`Remove ${item.title} from Piggy Bank`}
                        title={`Remove ${item.title} from Piggy Bank`}
                        className="rounded-[2px] p-1.5 text-[#444d46] hover:bg-[#fef2f2] hover:text-[#991b1b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#991b1b] cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Pinned Footer Settings */}
      <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-[#c8cfc4] bg-[#eaede6] px-4 py-2.5 text-xs">
        <div className="flex flex-col">
          <label
            htmlFor={fallbackSelectId}
            className="font-bold text-[#131815]"
          >
            Benchmark ETF
          </label>
          <span className="text-[11px] text-[#444d46]">
            100% local · zero servers
          </span>
        </div>
        <select
          id={fallbackSelectId}
          value={settings.defaultFallbackTicker}
          disabled={updatingSettings}
          onChange={(e) => handleChangeFallback(e.target.value)}
          className="rounded-[3px] border border-[#131815] bg-[#f4f5f0] px-2.5 py-1.5 text-xs font-semibold text-[#131815] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] cursor-pointer disabled:opacity-60"
        >
          {FALLBACK_TICKER_OPTIONS.map((opt) => (
            <option key={opt.ticker} value={opt.ticker}>
              {opt.label}
            </option>
          ))}
        </select>
      </footer>
    </div>
  );
};
