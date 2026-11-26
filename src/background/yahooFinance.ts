import { calculateCAGR } from "../shared/finance";
import { getCachedStock, setCachedStock } from "../shared/storage";
import { StockQuoteData } from "../shared/types";

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      meta?: {
        symbol?: string;
        shortName?: string;
        longName?: string;
        currency?: string;
        regularMarketPrice?: number;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{ close?: Array<number | null> }>;
        adjclose?: Array<{ adjclose?: Array<number | null> }>;
      };
    }>;
  };
}

/**
 * Fallback market baselines if live Yahoo Finance requests fail (e.g., offline or blocked).
 */
const OFFLINE_BASELINE_QUOTES: Record<
  string,
  { price: number; price5Y: number; companyName: string; currency?: string }
> = {
  VOO: { price: 545, price5Y: 325, companyName: "Vanguard S&P 500 ETF" },
  AMZN: { price: 210, price5Y: 155, companyName: "Amazon.com, Inc." },
  AAPL: { price: 235, price5Y: 118, companyName: "Apple Inc." },
  MSFT: { price: 425, price5Y: 215, companyName: "Microsoft Corporation" },
  GOOGL: { price: 175, price5Y: 88, companyName: "Alphabet Inc." },
  NVDA: { price: 138, price5Y: 13, companyName: "NVIDIA Corporation" },
  NKE: { price: 78, price5Y: 135, companyName: "NIKE, Inc." },
  SONY: { price: 20, price5Y: 18, companyName: "Sony Group Corporation" },
  WMT: { price: 90, price5Y: 50, companyName: "Walmart Inc." },
  TGT: { price: 135, price5Y: 175, companyName: "Target Corporation" },
  COST: { price: 960, price5Y: 380, companyName: "Costco Wholesale" },
};

const OFFLINE_USD_FX_RATES: Record<string, number> = {
  USD: 1,
  INR: 86.0,
  GBP: 0.79,
  EUR: 0.94,
  CAD: 1.40,
  AUD: 1.54,
  JPY: 154.0,
  AED: 3.67,
  SGD: 1.34,
};

export function parseYahooChartResponse(
  json: YahooChartResponse,
  fallbackTicker: string,
  fallbackCompanyName: string,
): StockQuoteData | null {
  const result = json.chart?.result?.[0];
  if (!result) return null;

  const meta = result.meta || {};
  const timestamps = result.timestamp || [];
  const adjCloses = result.indicators?.adjclose?.[0]?.adjclose;
  const rawCloses = result.indicators?.quote?.[0]?.close;
  const series = adjCloses && adjCloses.length > 0 ? adjCloses : rawCloses || [];

  let firstValidPrice: number | null = null;
  let firstValidTs: number | null = null;
  let lastValidPrice: number | null = null;
  let lastValidTs: number | null = null;

  for (let i = 0; i < series.length; i++) {
    const val = series[i];
    if (typeof val === "number" && Number.isFinite(val) && val > 0) {
      if (firstValidPrice === null) {
        firstValidPrice = val;
        firstValidTs = timestamps[i] ?? null;
      }
      lastValidPrice = val;
      lastValidTs = timestamps[i] ?? null;
    }
  }

  const currentPrice =
    typeof meta.regularMarketPrice === "number" && meta.regularMarketPrice > 0
      ? meta.regularMarketPrice
      : lastValidPrice;

  if (!currentPrice || currentPrice <= 0) return null;

  const price5YearsAgo = firstValidPrice ?? currentPrice;
  let years = 5;
  if (firstValidTs && lastValidTs && lastValidTs > firstValidTs) {
    years = Math.max(0.5, (lastValidTs - firstValidTs) / (365.25 * 24 * 3600));
  }

  const cagr5Year = calculateCAGR(price5YearsAgo, currentPrice, years);

  return {
    ticker: (meta.symbol || fallbackTicker).toUpperCase(),
    companyName: meta.shortName || meta.longName || fallbackCompanyName,
    currentPrice,
    currency: (meta.currency || "USD").toUpperCase(),
    price5YearsAgo,
    cagr5Year,
    fetchedAt: Date.now(),
    isFallbackEstimate: false,
  };
}

function buildFallbackQuote(
  ticker: string,
  companyName: string,
): StockQuoteData {
  const upper = ticker.toUpperCase();
  const baseline = OFFLINE_BASELINE_QUOTES[upper] || OFFLINE_BASELINE_QUOTES.VOO;
  return {
    ticker: upper,
    companyName: companyName || baseline.companyName,
    currentPrice: baseline.price,
    currency: baseline.currency || (upper.endsWith(".NS") ? "INR" : "USD"),
    price5YearsAgo: baseline.price5Y,
    cagr5Year: calculateCAGR(baseline.price5Y, baseline.price, 5),
    fetchedAt: Date.now(),
    isFallbackEstimate: true,
  };
}

async function fetchFromYahooEndpoints(
  ticker: string,
  range = "5y",
  interval = "1mo",
): Promise<YahooChartResponse> {
  const encoded = encodeURIComponent(ticker);
  const hosts = ["query1.finance.yahoo.com", "query2.finance.yahoo.com"];

  let lastError: unknown;
  for (const host of hosts) {
    const url = `https://${host}/v8/finance/chart/${encoded}?range=${range}&interval=${interval}`;
    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      });
      if (!response.ok) {
        throw new Error(`Yahoo HTTP ${response.status}`);
      }
      return (await response.json()) as YahooChartResponse;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Failed to fetch stock data");
}

export async function getStockQuoteData(
  ticker: string,
  companyName: string,
): Promise<StockQuoteData> {
  const cached = await getCachedStock(ticker);
  if (cached) return cached;

  try {
    const raw = await fetchFromYahooEndpoints(ticker, "5y", "1mo");
    const parsed = parseYahooChartResponse(raw, ticker, companyName);
    if (parsed) {
      await setCachedStock(parsed);
      return parsed;
    }
  } catch {
    // Fall through to resilient offline fallback
  }

  return buildFallbackQuote(ticker, companyName);
}

/**
 * Fetches FX multiplier to convert 1 unit of `fromCurrency` into `toCurrency`.
 */
export async function getExchangeRate(
  fromCurrency: string,
  toCurrency: string,
): Promise<number> {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();
  if (from === to) return 1;

  const pairSymbol = `${from}${to}=X`;
  const cached = await getCachedStock(pairSymbol);
  if (cached && cached.currentPrice > 0) {
    return cached.currentPrice;
  }

  try {
    const raw = await fetchFromYahooEndpoints(pairSymbol, "1d", "1d");
    const parsed = parseYahooChartResponse(raw, pairSymbol, pairSymbol);
    if (parsed && parsed.currentPrice > 0) {
      await setCachedStock(parsed);
      return parsed.currentPrice;
    }
  } catch {
    // Fallback to offline cross-rate via USD
  }

  const fromPerUsd = OFFLINE_USD_FX_RATES[from];
  const toPerUsd = OFFLINE_USD_FX_RATES[to];
  if (fromPerUsd && toPerUsd) {
    return toPerUsd / fromPerUsd;
  }
  return 1;
}
