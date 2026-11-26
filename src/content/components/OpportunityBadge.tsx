import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  History,
  PiggyBank,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { formatCurrency, formatShares } from "../../shared/finance";
import {
  DetectedProduct,
  OpportunityCalculation,
} from "../../shared/types";

interface OpportunityBadgeProps {
  product: DetectedProduct;
  calculation: OpportunityCalculation;
  floating?: boolean;
  onSaveToPiggyBank: (
    product: DetectedProduct,
    calculation: OpportunityCalculation,
  ) => Promise<void>;
}

const MATCH_SOURCE_LABEL: Record<OpportunityCalculation["matchedVia"], string> = {
  brand: "Brand Stock",
  retailer: "Store Stock",
  index: "S&P 500 Benchmark",
};

export const OpportunityBadge: React.FC<OpportunityBadgeProps> = ({
  product,
  calculation,
  floating = false,
  onSaveToPiggyBank,
}) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleDocClick = (e: MouseEvent) => {
      const path = e.composedPath();
      if (containerRef.current && !path.includes(containerRef.current)) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleDocClick);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleDocClick);
    };
  }, [open]);

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (saving || saved) return;
    setSaving(true);
    try {
      await onSaveToPiggyBank(product, calculation);
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  const formatted10Y = formatCurrency(
    calculation.future10Y,
    calculation.currency,
  );
  const formatted5Y = formatCurrency(
    calculation.future5Y,
    calculation.currency,
  );
  const formattedPrice = formatCurrency(
    calculation.price,
    calculation.currency,
  );
  const formattedPast = formatCurrency(
    calculation.historicalAnchor5Y,
    calculation.currency,
  );
  const sharesStr = formatShares(calculation.fractionalShares);
  const annualPct = (calculation.projectionRate * 100).toFixed(1);
  const pastPct = calculation.historicalGainPct;

  return (
    <div
      ref={containerRef}
      className={
        floating
          ? "fixed bottom-5 right-5 z-[2147483647] inline-block text-left"
          : "relative inline-flex items-center align-middle ml-2 z-[2147483640]"
      }
    >
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        title="Click to view investment opportunity cost"
        className="group inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-slate-950/95 px-2.5 py-1 text-xs font-medium text-emerald-300 shadow-sm backdrop-blur transition-all hover:border-emerald-400 hover:bg-slate-900 hover:text-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-400/50 cursor-pointer"
      >
        <TrendingUp className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
        <span className="whitespace-nowrap">
          <strong className="font-semibold text-white">{sharesStr}</strong>{" "}
          {calculation.ticker}
        </span>
        <span className="text-slate-500">·</span>
        <span className="whitespace-nowrap text-emerald-300">
          {formatted10Y} in 10y
        </span>
        <ChevronDown
          className={`h-3 w-3 text-slate-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`w-[340px] rounded-2xl border border-slate-700/80 bg-slate-950 p-4 text-slate-100 shadow-2xl ring-1 ring-black/60 ${
            floating
              ? "absolute bottom-11 right-0"
              : "fixed bottom-6 right-6 z-[2147483647] sm:absolute sm:bottom-auto sm:top-full sm:left-0 sm:right-auto sm:mt-2"
          }`}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-bold tracking-wide text-emerald-300 ring-1 ring-inset ring-emerald-500/30">
                  {calculation.ticker}
                </span>
                <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-300">
                  {MATCH_SOURCE_LABEL[calculation.matchedVia]}
                </span>
              </div>
              <p className="mt-1 truncate text-xs font-medium text-slate-300">
                {calculation.companyName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close opportunity cost card"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Fractional Share Equivalent */}
          <div className="mt-3 rounded-xl bg-slate-900/90 p-3 border border-slate-800/80">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-400">
                {formattedPrice} buys today
              </span>
              <span className="text-[11px] text-slate-400">
                @{" "}
                {formatCurrency(
                  calculation.currentSharePrice,
                  calculation.currency,
                )}
                /sh
              </span>
            </div>
            <div className="mt-1 text-lg font-bold text-white">
              {sharesStr}{" "}
              <span className="text-sm font-semibold text-emerald-400">
                shares of {calculation.ticker}
              </span>
            </div>
          </div>

          {/* 5-Year Historical Anchor ("What If") */}
          <div className="mt-2.5 flex items-start gap-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 p-3">
            <History className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <p className="text-slate-200">
                If you invested{" "}
                <strong className="text-white">{formattedPrice}</strong> in{" "}
                {calculation.ticker} 5 years ago, it would be worth{" "}
                <strong className="text-amber-300">{formattedPast}</strong> today
                <span
                  className={`ml-1 font-semibold ${
                    pastPct >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  ({pastPct >= 0 ? "+" : ""}
                  {pastPct.toFixed(0)}%)
                </span>
                .
              </p>
            </div>
          </div>

          {/* Fixed 5-Year & 10-Year Projection Cards */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1 font-medium text-slate-300">
                <Sparkles className="h-3 w-3 text-emerald-400" />
                Future Compounding
              </span>
              <span>
                Est. {annualPct}% / yr
                {calculation.projectionRateAdjusted ? " (normalized)" : ""}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5">
                <div className="text-[11px] font-medium text-slate-400">
                  In 5 Years
                </div>
                <div className="mt-0.5 text-base font-bold text-emerald-300">
                  {formatted5Y}
                </div>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/40 p-2.5">
                <div className="text-[11px] font-medium text-emerald-300/80">
                  In 10 Years
                </div>
                <div className="mt-0.5 text-base font-bold text-emerald-400">
                  {formatted10Y}
                </div>
              </div>
            </div>
          </div>

          {/* Gamified "Save Instead" CTA */}
          <div className="mt-3.5">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || saved}
              className={`flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                saved
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                  : "bg-emerald-500 text-slate-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20"
              }`}
            >
              {saved ? (
                <>
                  <Check className="h-4 w-4" />
                  Saved {formattedPrice} to Piggy Bank!
                </>
              ) : (
                <>
                  <PiggyBank className="h-4 w-4" />
                  {saving
                    ? "Saving..."
                    : `Skip Purchase & Save ${formattedPrice}`}
                </>
              )}
            </button>
            {calculation.isFallbackEstimate && (
              <p className="mt-2 text-center text-[10px] text-slate-500">
                Using cached baseline estimate (live quote unavailable).
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
