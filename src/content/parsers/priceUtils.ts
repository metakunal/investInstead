export interface ParsedPrice {
  price: number;
  currency: string;
}

const CURRENCY_SYMBOL_MAP: Record<string, string> = {
  "$": "USD",
  "US$": "USD",
  "CA$": "CAD",
  "C$": "CAD",
  "A$": "AUD",
  "£": "GBP",
  "€": "EUR",
  "₹": "INR",
  "¥": "JPY",
};

/**
 * Extracts a numeric price and ISO currency code from messy storefront text.
 * Supports US ($1,299.99), UK (£89.99), EU (€199,99), and India (₹24,990).
 */
export function parsePriceText(raw: string | null | undefined): ParsedPrice | null {
  if (!raw) return null;
  const text = raw.replace(/\s+/g, " ").trim();
  if (!text) return null;

  let currency = "USD";
  for (const [symbol, code] of Object.entries(CURRENCY_SYMBOL_MAP)) {
    if (text.includes(symbol)) {
      currency = code;
      break;
    }
  }

  // Extract the first numeric sequence with optional separators
  const match = text.match(/(\d[\d.,]*)/);
  if (!match) return null;

  let numStr = match[1];
  const lastComma = numStr.lastIndexOf(",");
  const lastDot = numStr.lastIndexOf(".");

  if (lastComma > -1 && lastDot > -1) {
    // Both separators exist: whichever comes last is the decimal separator
    if (lastComma > lastDot) {
      numStr = numStr.replace(/\./g, "").replace(",", ".");
    } else {
      numStr = numStr.replace(/,/g, "");
    }
  } else if (lastComma > -1) {
    // Only comma(s): if followed by 2 digits at end (e.g. 19,99), treat as decimal
    const afterComma = numStr.slice(lastComma + 1);
    if (afterComma.length === 2 && !numStr.slice(0, lastComma).includes(",")) {
      numStr = numStr.replace(",", ".");
    } else {
      numStr = numStr.replace(/,/g, "");
    }
  }

  const price = Number.parseFloat(numStr);
  if (!Number.isFinite(price) || price <= 0) return null;

  return { price, currency };
}
