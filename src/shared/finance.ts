import {
  CurrencySummary,
  OpportunityCalculation,
  SavedPurchase,
  StockQuoteData,
  TickerMatchSource,
} from "./types";

const MIN_PROJECTION_RATE = 0.07; // 7% conservative baseline floor
const MAX_PROJECTION_RATE = 0.28; // 28% upper cap to keep 10y projections grounded

export function calculateCAGR(
  startValue: number,
  endValue: number,
  years: number,
): number {
  if (startValue <= 0 || endValue <= 0 || years <= 0) return 0;
  return Math.pow(endValue / startValue, 1 / years) - 1;
}

export function calculateFutureValue(
  principal: number,
  annualRate: number,
  years: number,
): number {
  if (principal <= 0 || years < 0) return Math.max(0, principal);
  return principal * Math.pow(1 + annualRate, years);
}

/**
 * Computes fractional shares, 5-year historical "what if" anchor,
 * and normalized 5-year / 10-year future compounding projections.
 *
 * `fxRateToProductCurrency` converts 1 unit of `stock.currency` into `productCurrency`.
 * Example: if product is INR and stock is USD, fxRateToProductCurrency ≈ 92.5.
 */
export function calculateOpportunityCost(params: {
  price: number;
  productCurrency?: string;
  fxRateToProductCurrency?: number;
  stock: StockQuoteData;
  matchedVia: TickerMatchSource;
}): OpportunityCalculation {
  const {
    price,
    productCurrency,
    fxRateToProductCurrency = 1,
    stock,
    matchedVia,
  } = params;

  const displayCurrency = (productCurrency || stock.currency || "USD").toUpperCase();
  const safeFx =
    fxRateToProductCurrency > 0 && Number.isFinite(fxRateToProductCurrency)
      ? fxRateToProductCurrency
      : 1;

  const rawStockPrice = stock.currentPrice > 0 ? stock.currentPrice : 1;
  const sharePriceInDisplayCurrency = rawStockPrice * safeFx;
  const fractionalShares = price / sharePriceInDisplayCurrency;

  const historicalMultiplier =
    stock.price5YearsAgo > 0 ? rawStockPrice / stock.price5YearsAgo : 1;
  const historicalAnchor5Y = price * historicalMultiplier;
  const historicalGainPct = (historicalMultiplier - 1) * 100;

  const rawCagr = stock.cagr5Year;
  let projectionRate = rawCagr;
  let projectionRateAdjusted = false;

  if (!Number.isFinite(rawCagr) || rawCagr < MIN_PROJECTION_RATE) {
    projectionRate = MIN_PROJECTION_RATE;
    projectionRateAdjusted = true;
  } else if (rawCagr > MAX_PROJECTION_RATE) {
    projectionRate = MAX_PROJECTION_RATE;
    projectionRateAdjusted = true;
  }

  return {
    price,
    currency: displayCurrency,
    ticker: stock.ticker,
    companyName: stock.companyName,
    matchedVia,
    currentSharePrice: sharePriceInDisplayCurrency,
    fractionalShares,
    historicalAnchor5Y,
    historicalGainPct,
    cagr5Year: rawCagr,
    projectionRate,
    projectionRateAdjusted,
    future5Y: calculateFutureValue(price, projectionRate, 5),
    future10Y: calculateFutureValue(price, projectionRate, 10),
    isFallbackEstimate: Boolean(stock.isFallbackEstimate),
  };
}

export function formatCurrency(amount: number, currency = "USD"): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const safeCurrency = (currency || "USD").trim().toUpperCase() || "USD";
  const locale = safeCurrency === "INR" ? "en-IN" : "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: safeCurrency,
      maximumFractionDigits: Math.abs(safeAmount) >= 1000 ? 0 : 2,
    }).format(safeAmount);
  } catch {
    const sym = safeCurrency === "INR" ? "₹" : safeCurrency === "USD" ? "$" : `${safeCurrency} `;
    return `${sym}${safeAmount.toFixed(Math.abs(safeAmount) >= 1000 ? 0 : 2)}`;
  }
}

export function formatShares(shares: number): string {
  if (!Number.isFinite(shares) || shares < 0) return "0.0000";
  if (shares >= 10) return shares.toFixed(2);
  if (shares >= 1) return shares.toFixed(3);
  return shares.toFixed(4);
}

/**
 * Aggregates saved purchases per currency without mixing values across currencies.
 * Preserves order of first appearance (most recent item's currency first).
 */
export function summarizePiggyBankByCurrency(
  items: SavedPurchase[],
): CurrencySummary[] {
  const groups = new Map<
    string,
    { totalSaved: number; totalProjected10Y: number; itemCount: number }
  >();

  for (const item of items) {
    if (
      !item ||
      !Number.isFinite(item.price) ||
      item.price <= 0 ||
      !Number.isFinite(item.projected10Y) ||
      item.projected10Y < 0
    ) {
      continue;
    }
    const currency = (item.currency || "USD").trim().toUpperCase() || "USD";
    const existing = groups.get(currency) ?? {
      totalSaved: 0,
      totalProjected10Y: 0,
      itemCount: 0,
    };
    existing.totalSaved += item.price;
    existing.totalProjected10Y += item.projected10Y;
    existing.itemCount += 1;
    groups.set(currency, existing);
  }

  return Array.from(groups.entries()).map(([currency, stats]) => ({
    currency,
    totalSaved: stats.totalSaved,
    totalProjected10Y: stats.totalProjected10Y,
    itemCount: stats.itemCount,
    multiplier: stats.totalSaved > 0 ? stats.totalProjected10Y / stats.totalSaved : 0,
  }));
}
