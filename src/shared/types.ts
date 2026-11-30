export type TickerMatchSource = "brand" | "retailer" | "index";

export interface TickerMatch {
  ticker: string;
  companyName: string;
  matchedVia: TickerMatchSource;
}

export interface StockQuoteData {
  ticker: string;
  companyName: string;
  currentPrice: number;
  currency: string;
  price5YearsAgo: number;
  cagr5Year: number;
  fetchedAt: number;
  isFallbackEstimate?: boolean;
}

export interface DetectedProduct {
  title: string;
  price: number;
  currency: string;
  brand: string | null;
  retailerDomain: string;
  url: string;
}

export interface OpportunityCalculation {
  price: number;
  currency: string;
  ticker: string;
  companyName: string;
  matchedVia: TickerMatchSource;
  currentSharePrice: number;
  fractionalShares: number;
  historicalAnchor5Y: number;
  historicalGainPct: number;
  cagr5Year: number;
  projectionRate: number;
  projectionRateAdjusted: boolean;
  future5Y: number;
  future10Y: number;
  isFallbackEstimate: boolean;
  alreadySaved?: boolean;
}

export interface CurrencySummary {
  currency: string;
  totalSaved: number;
  totalProjected10Y: number;
  itemCount: number;
  multiplier: number;
}

export interface SavedPurchase {
  id: string;
  title: string;
  price: number;
  currency: string;
  ticker: string;
  companyName: string;
  fractionalShares: number;
  projected10Y: number;
  url: string;
  savedAt: number;
}

export interface UserSettings {
  enabled: boolean;
  defaultFallbackTicker: string;
}

export type ExtensionMessage =
  | {
      type: "GET_OPPORTUNITY_COST";
      payload: DetectedProduct;
    }
  | {
      type: "SAVE_TO_PIGGY_BANK";
      payload: Omit<SavedPurchase, "id" | "savedAt">;
    }
  | {
      type: "GET_PIGGY_BANK";
    }
  | {
      type: "REMOVE_SAVED_ITEM";
      payload: { id: string };
    }
  | {
      type: "CLEAR_PIGGY_BANK";
    }
  | {
      type: "GET_SETTINGS";
    }
  | {
      type: "UPDATE_SETTINGS";
      payload: Partial<UserSettings>;
    };

export interface ExtensionResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}
