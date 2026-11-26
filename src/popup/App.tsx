import React, { useEffect, useState } from "react";
import {
  ExternalLink,
  PiggyBank,
  Power,
  Settings2,
  Sparkles,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { getBrowserApi } from "../shared/browser";
import { formatCurrency, formatShares } from "../shared/finance";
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

export const App: React.FC = () => {
  const [items, setItems] = useState<SavedPurchase[]>([]);
  const [settings, setSettings] = useState<UserSettings>({
    enabled: true,
    defaultFallbackTicker: "VOO",
  });
  const [loading, setLoading] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);

  const browser = getBrowserApi();

  useEffect(() => {
    async function load() {
      try {
        const [piggyRes, settingsRes] = (await Promise.all([
          browser.runtime.sendMessage({ type: "GET_PIGGY_BANK" }),
          browser.runtime.sendMessage({ type: "GET_SETTINGS" }),
        ])) as [
          ExtensionResponse<SavedPurchase[]>,
          ExtensionResponse<UserSettings>,
        ];

        if (piggyRes?.ok && Array.isArray(piggyRes.data)) {
          setItems(piggyRes.data);
        }
        if (settingsRes?.ok && settingsRes.data) {
          setSettings(settingsRes.data);
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [browser]);

  const handleToggleEnabled = async () => {
    const nextEnabled = !settings.enabled;
    setSettings((prev) => ({ ...prev, enabled: nextEnabled }));
    const res = (await browser.runtime.sendMessage({
      type: "UPDATE_SETTINGS",
      payload: { enabled: nextEnabled },
    })) as ExtensionResponse<UserSettings>;
    if (res?.ok && res.data) {
      setSettings(res.data);
    }
  };

  const handleChangeFallback = async (ticker: string) => {
    setSettings((prev) => ({ ...prev, defaultFallbackTicker: ticker }));
    const res = (await browser.runtime.sendMessage({
      type: "UPDATE_SETTINGS",
      payload: { defaultFallbackTicker: ticker },
    })) as ExtensionResponse<UserSettings>;
    if (res?.ok && res.data) {
      setSettings(res.data);
    }
  };

  const handleRemove = async (id: string) => {
    const res = (await browser.runtime.sendMessage({
      type: "REMOVE_SAVED_ITEM",
      payload: { id },
    })) as ExtensionResponse<SavedPurchase[]>;
    if (res?.ok && Array.isArray(res.data)) {
      setItems(res.data);
    }
  };

  const handleClear = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    const res = (await browser.runtime.sendMessage({
      type: "CLEAR_PIGGY_BANK",
    })) as ExtensionResponse<SavedPurchase[]>;
    if (res?.ok && Array.isArray(res.data)) {
      setItems(res.data);
    }
    setConfirmClear(false);
  };

  const totalSaved = items.reduce((sum, item) => sum + item.price, 0);
  const totalProjected10Y = items.reduce(
    (sum, item) => sum + item.projected10Y,
    0,
  );
  const summaryCurrency = items[0]?.currency || "USD";
  const multiplier = totalSaved > 0 ? totalProjected10Y / totalSaved : 0;

  return (
    <div className="flex min-h-[460px] w-[380px] flex-col bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 ring-1 ring-emerald-500/30">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white">
              Invest Instead
            </h1>
            <p className="text-[11px] text-slate-400">
              Opportunity Cost Piggy Bank
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleEnabled}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
            settings.enabled
              ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-emerald-500/25"
              : "bg-slate-800 text-slate-400 ring-1 ring-slate-700 hover:text-slate-200"
          }`}
          title={
            settings.enabled
              ? "Active on shopping sites (click to pause)"
              : "Paused (click to resume)"
          }
        >
          <Power className="h-3 w-3" />
          {settings.enabled ? "Active" : "Paused"}
        </button>
      </header>

      {/* Hero Portfolio Summary */}
      <section className="p-4 pb-3">
        <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/50 p-4 shadow-lg">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-medium text-slate-300">
              <PiggyBank className="h-3.5 w-3.5 text-emerald-400" />
              Total Impulse Savings
            </span>
            <span>
              {items.length} {items.length === 1 ? "item" : "items"} skipped
            </span>
          </div>

          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-extrabold tracking-tight text-white">
              {formatCurrency(totalSaved, summaryCurrency)}
            </span>
            {multiplier > 0 && (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                {multiplier.toFixed(1)}x in 10y
              </span>
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5 text-xs">
            <span className="flex items-center gap-1 text-slate-400">
              <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
              10-Year Projected Portfolio
            </span>
            <span className="font-bold text-emerald-400">
              {formatCurrency(totalProjected10Y, summaryCurrency)}
            </span>
          </div>
        </div>
      </section>

      {/* Skipped Items Feed */}
      <section className="flex-1 overflow-y-auto px-4 pb-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Skipped Purchases
          </h2>
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              onMouseLeave={() => setConfirmClear(false)}
              className="text-[11px] font-medium text-slate-400 hover:text-rose-400 cursor-pointer"
            >
              {confirmClear ? "Confirm clear all?" : "Clear all"}
            </button>
          )}
        </div>

        {loading ? (
          <div className="py-10 text-center text-xs text-slate-500">
            Loading Piggy Bank...
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center">
            <PiggyBank className="mx-auto h-7 w-7 text-slate-600" />
            <p className="mt-2 text-xs font-medium text-slate-300">
              Your Piggy Bank is empty
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Browse Amazon, Apple, or any online store, click the green badge
              next to a price, and choose{" "}
              <span className="text-emerald-400">Skip Purchase & Save</span>.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => (
              <li
                key={item.id}
                className="group rounded-xl border border-slate-800/90 bg-slate-900/70 p-2.5 transition-colors hover:border-slate-700"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-200">
                      {item.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-semibold text-emerald-300">
                        {item.ticker}
                      </span>
                      <span className="text-slate-400">
                        {formatShares(item.fractionalShares)} sh
                      </span>
                      <span className="text-slate-600">·</span>
                      <span className="text-slate-300 font-medium">
                        {formatCurrency(item.price, item.currency)}
                      </span>
                      <span className="text-slate-500">→</span>
                      <span className="font-semibold text-emerald-400">
                        {formatCurrency(item.projected10Y, item.currency)} (10y)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      title="Open product page"
                      className="rounded-md p-1 text-slate-500 hover:bg-slate-800 hover:text-slate-200"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      title="Remove item"
                      className="rounded-md p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Footer Settings */}
      <footer className="flex items-center justify-between border-t border-slate-800 bg-slate-900/50 px-4 py-2.5 text-[11px]">
        <span className="flex items-center gap-1.5 text-slate-400">
          <Settings2 className="h-3.5 w-3.5 text-slate-500" />
          Default Index Fallback
        </span>
        <select
          value={settings.defaultFallbackTicker}
          onChange={(e) => handleChangeFallback(e.target.value)}
          className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 focus:border-emerald-500 focus:outline-none cursor-pointer"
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
