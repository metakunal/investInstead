import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import {
  formatCurrency,
  formatShares,
  summarizePiggyBankByCurrency,
} from "../../shared/finance";
import {
  CurrencySummary,
  DetectedProduct,
  OpportunityCalculation,
  SavedPurchase,
} from "../../shared/types";

interface OpportunityBadgeProps {
  product: DetectedProduct;
  calculation: OpportunityCalculation;
  floating?: boolean;
  defaultOpen?: boolean;
  onSaveToPiggyBank: (
    product: DetectedProduct,
    calculation: OpportunityCalculation,
  ) => Promise<SavedPurchase[] | void>;
}

const INDEX_TICKER_LABEL: Record<string, string> = {
  VOO: "S&P 500 ETF",
  QQQ: "Nasdaq 100 ETF",
  VTI: "Total Market ETF",
};

function getMatchSourceLabel(
  matchedVia: OpportunityCalculation["matchedVia"],
  ticker: string,
): string {
  if (matchedVia === "brand") return "Brand Stock";
  if (matchedVia === "retailer") return "Store Stock";
  return INDEX_TICKER_LABEL[ticker.toUpperCase()] ?? "Market ETF";
}

interface CardCoords {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

export const OpportunityBadge: React.FC<OpportunityBadgeProps> = ({
  product,
  calculation,
  floating = false,
  defaultOpen = false,
  onSaveToPiggyBank,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(Boolean(calculation.alreadySaved));
  const [savedPiggySummary, setSavedPiggySummary] =
    useState<CurrencySummary | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [cardCoords, setCardCoords] = useState<CardCoords>({
    bottom: 24,
    right: 24,
  });
  const cardId = useId();
  const headingId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    setSaved(Boolean(calculation.alreadySaved));
    setSavedPiggySummary(null);
    setSaveError(null);
  }, [
    calculation.alreadySaved,
    product.url,
    calculation.price,
    calculation.ticker,
  ]);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      closeButtonRef.current?.focus();
    } else if (!open && wasOpenRef.current) {
      buttonRef.current?.focus();
    }
    wasOpenRef.current = open;
  }, [open]);

  const updateCardPosition = () => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;

    if (floating || !buttonRef.current) {
      setCardCoords({ bottom: 64, right: 20 });
      return;
    }

    const rect = buttonRef.current.getBoundingClientRect();
    const cardWidth = Math.min(360, Math.max(260, vw - margin * 2));
    const measuredHeight = cardRef.current?.getBoundingClientRect().height;
    const cardHeight =
      measuredHeight && measuredHeight > 0
        ? Math.min(measuredHeight, vh - margin * 2)
        : Math.min(360, vh - margin * 2);

    const coords: CardCoords = {};

    if (rect.bottom < 0) {
      coords.top = margin;
    } else if (rect.top > vh) {
      coords.bottom = margin;
    } else {
      const spaceBelow = vh - rect.bottom - margin - 8;
      const spaceAbove = rect.top - margin - 8;

      if (spaceBelow >= cardHeight) {
        coords.top = Math.max(margin, rect.bottom + 8);
      } else if (spaceAbove >= cardHeight) {
        coords.bottom = Math.max(margin, vh - rect.top + 8);
      } else if (spaceBelow >= spaceAbove) {
        coords.top = Math.max(
          margin,
          Math.min(rect.bottom + 8, vh - cardHeight - margin),
        );
      } else {
        coords.bottom = Math.max(
          margin,
          Math.min(vh - rect.top + 8, vh - cardHeight - margin),
        );
      }
    }

    coords.left = Math.max(margin, Math.min(rect.left, vw - cardWidth - margin));
    setCardCoords(coords);
  };

  useEffect(() => {
    if (!open) return;

    updateCardPosition();
    let rafId: number | null = requestAnimationFrame(() => {
      rafId = null;
      updateCardPosition();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const handleDocClick = (e: MouseEvent) => {
      const path = e.composedPath();
      if (containerRef.current && !path.includes(containerRef.current)) {
        setOpen(false);
      }
    };
    const handleReposition = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateCardPosition();
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);
    document.addEventListener("mousedown", handleDocClick);
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
      document.removeEventListener("mousedown", handleDocClick);
    };
  }, [open, floating, saveError, saved]);

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (saving || saved) return;
    setSaving(true);
    setSaveError(null);
    try {
      const updatedItems = await onSaveToPiggyBank(product, calculation);
      if (Array.isArray(updatedItems) && updatedItems.length > 0) {
        const summaries = summarizePiggyBankByCurrency(updatedItems);
        const match =
          summaries.find(
            (s) => s.currency === calculation.currency.toUpperCase(),
          ) ?? summaries[0];
        setSavedPiggySummary(match ?? null);
      }
      setSaved(true);
    } catch (err) {
      setSaveError(
        err instanceof Error && err.message
          ? err.message
          : "Could not save to Piggy Bank. Try again.",
      );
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
  const annualPct = (
    Number.isFinite(calculation.projectionRate)
      ? calculation.projectionRate * 100
      : 7
  ).toFixed(1);
  const pastPct = Number.isFinite(calculation.historicalGainPct)
    ? calculation.historicalGainPct
    : 0;

  return (
    <div
      ref={containerRef}
      className={
        floating
          ? "fixed bottom-5 right-5 z-[2147483647] inline-block text-left"
          : "relative inline-flex max-w-full items-center align-middle ms-2"
      }
    >
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? cardId : undefined}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        title="Invest Instead: view stock equivalent and 10-year projection"
        className="group inline-flex max-w-[calc(100vw-24px)] items-stretch overflow-hidden rounded-[3px] border border-[#131815] bg-[#f4f5f0] text-xs text-[#131815] shadow-sm ring-1 ring-[#c8cfc4]/70 transition-colors motion-reduce:transition-none hover:bg-[#eaede6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] cursor-pointer"
      >
        <span className="inline-flex min-w-0 items-center bg-[#131815] px-2 py-1 font-bold tracking-wide text-[#f4f5f0] tabular-nums">
          <span className="truncate">
            {sharesStr} {calculation.ticker}
          </span>
        </span>
        <span className="inline-flex min-w-0 items-center gap-1.5 px-2.5 py-1 font-semibold tabular-nums">
          <span className="truncate text-[#0d5c3d]">
            +10Y → {formatted10Y}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`h-3.5 w-3.5 shrink-0 text-[#444d46] transition-transform motion-reduce:transition-none ${
              open ? "rotate-180" : ""
            }`}
          />
        </span>
      </button>

      {open && (
        <div
          id={cardId}
          ref={cardRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby={headingId}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "fixed",
            top: cardCoords.top,
            bottom: cardCoords.bottom,
            left: cardCoords.left,
            right: cardCoords.right,
          }}
          className="fare-plaque-reveal z-[2147483647] w-[360px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-24px)] overflow-y-auto rounded-[4px] border-[1.5px] border-[#131815] bg-[#f4f5f0] text-[#131815] shadow-[0_14px_32px_rgba(19,24,21,0.16)]"
        >
          {/* Header Rail */}
          <div className="flex items-start justify-between gap-2 border-b border-[#c8cfc4] bg-[#eaede6] px-4 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id={headingId}
                  className="text-sm font-bold tracking-tight text-[#131815] truncate"
                  title={`${calculation.ticker} · ${calculation.companyName}`}
                >
                  {calculation.ticker}
                </h2>
                <span
                  className={`rounded-[2px] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white ${
                    calculation.matchedVia === "index"
                      ? "bg-[#1d4ed8]"
                      : "bg-[#131815]"
                  }`}
                >
                  {getMatchSourceLabel(
                    calculation.matchedVia,
                    calculation.ticker,
                  )}
                </span>
              </div>
              <p
                title={calculation.companyName}
                className="mt-0.5 truncate text-xs font-medium text-[#444d46]"
              >
                {calculation.companyName}
              </p>
            </div>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close opportunity cost card"
              className="rounded-[3px] p-1.5 text-[#444d46] hover:bg-[#dfe4da] hover:text-[#131815] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] cursor-pointer"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          {/* 3-Column Fare Comparison Timetable */}
          <div className="grid grid-cols-3 border-b border-[#c8cfc4] tabular-nums">
            <div className="border-r border-[#c8cfc4] px-3.5 py-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#444d46]">
                Today
              </div>
              <div className="mt-1 text-lg font-bold leading-tight text-[#131815] truncate">
                {formattedPrice}
              </div>
            </div>
            <div className="border-r border-[#c8cfc4] px-3.5 py-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#444d46]">
                +5 Years
              </div>
              <div className="mt-1 text-lg font-bold leading-tight text-[#131815] truncate">
                {formatted5Y}
              </div>
            </div>
            <div className="bg-[#e8efe9] px-3.5 py-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#0d5c3d]">
                +10 Years
              </div>
              <div className="mt-1 text-lg font-extrabold leading-tight text-[#0d5c3d] truncate">
                {formatted10Y}
              </div>
            </div>
          </div>

          {/* Ruled Schedule Facts */}
          <div className="flex items-center justify-between gap-2 border-b border-[#c8cfc4] px-4 py-2.5 text-xs tabular-nums">
            <span className="font-medium text-[#131815]">
              <strong>{sharesStr}</strong> shares{" "}
              <span className="text-[#444d46]">
                @{" "}
                {formatCurrency(
                  calculation.currentSharePrice,
                  calculation.currency,
                )}
                /sh
              </span>
            </span>
            <span
              className="text-[#444d46]"
              title={
                calculation.projectionRateAdjusted
                  ? calculation.projectionRate <= 0.0701
                    ? "5-year return was below 7%; projection uses a conservative 7% annual floor."
                    : "5-year growth exceeded 28%/yr; projection is capped at 28%/yr for realism."
                  : "Based on 5-year historical compound annual growth rate."
              }
            >
              Est. {annualPct}%/yr
              {calculation.projectionRateAdjusted
                ? calculation.projectionRate <= 0.0701
                  ? " (7% floor)"
                  : " (28% cap)"
                : ""}
            </span>
          </div>

          <div className="border-b border-[#c8cfc4] px-4 py-2.5 text-xs leading-relaxed text-[#444d46] tabular-nums">
            <strong className="font-semibold text-[#131815]">5y anchor:</strong>{" "}
            {formattedPrice} in {calculation.ticker} 5 years ago would be{" "}
            <strong className="font-semibold text-[#131815]">
              {formattedPast}
            </strong>{" "}
            today{" "}
            <span
              className={`font-bold ${
                pastPct >= 0 ? "text-[#0d5c3d]" : "text-[#991b1b]"
              }`}
            >
              ({pastPct >= 0 ? "+" : ""}
              {pastPct.toFixed(0)}%)
            </span>
            .{pastPct < 0 ? " Forward estimate uses a 7% baseline." : ""}
          </div>

          {/* Action & Local Attribution */}
          <div className="p-4">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || saved}
              className={`flex w-full items-center justify-center gap-2 rounded-[3px] px-3 py-2.5 text-xs font-bold transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] ${
                saved
                  ? "border border-[#0d5c3d] bg-[#e8efe9] text-[#0d5c3d] cursor-default"
                  : "bg-[#0d5c3d] text-white hover:bg-[#09442d] cursor-pointer"
              }`}
            >
              {saved ? (
                <>
                  <Check aria-hidden="true" className="h-4 w-4 shrink-0" />
                  Saved {formattedPrice} to Piggy Bank
                </>
              ) : saving ? (
                "Saving to Piggy Bank..."
              ) : (
                `Skip Purchase & Save ${formattedPrice}`
              )}
            </button>
            <span className="sr-only" aria-live="polite">
              {saved ? `Saved ${formattedPrice} to Piggy Bank` : ""}
            </span>
            {saved && savedPiggySummary && (
              <p className="mt-2 rounded-[3px] border border-[#0d5c3d]/40 bg-[#e8efe9] px-2.5 py-1.5 text-center text-xs text-[#131815] tabular-nums">
                Piggy Bank:{" "}
                <strong>
                  {formatCurrency(
                    savedPiggySummary.totalSaved,
                    savedPiggySummary.currency,
                  )}{" "}
                  saved
                </strong>{" "}
                →{" "}
                <strong className="text-[#0d5c3d]">
                  {formatCurrency(
                    savedPiggySummary.totalProjected10Y,
                    savedPiggySummary.currency,
                  )}{" "}
                  in 10y
                </strong>
              </p>
            )}
            {saveError && (
              <p
                role="alert"
                className="mt-2 rounded-[3px] border border-[#991b1b]/40 bg-[#fef2f2] px-2.5 py-1.5 text-center text-xs font-medium text-[#991b1b]"
              >
                {saveError}
              </p>
            )}
            <p className="mt-2.5 text-center text-xs text-[#444d46]">
              {calculation.isFallbackEstimate
                ? "Cached baseline quote (live quote unavailable) · stored locally"
                : "Invest Instead · stored locally · not financial advice"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
