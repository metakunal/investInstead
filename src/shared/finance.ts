import {
  OpportunityCalculation,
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
  const locale = currency === "INR" ? "en-IN" : "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: amount >= 1000 ? 0 : 2,
    }).format(amount);
  } catch {
    const sym = currency === "INR" ? "₹" : "$";
    return `${sym}${amount.toFixed(amount >= 1000 ? 0 : 2)}`;
  }
}

export function formatShares(shares: number): string {
  if (shares >= 10) return shares.toFixed(2);
  if (shares >= 1) return shares.toFixed(3);
  return shares.toFixed(4);
}
