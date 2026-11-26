import { normalizeDomain } from "../../shared/tickers";

export interface ParsedPrice {
  price: number;
  currency: string;
}

const CURRENCY_SYMBOL_PATTERNS: Array<[RegExp, string]> = [
  [/₹|\bINR\b|\bRs\.?/i, "INR"],
  [/US\$|\bUSD\b/, "USD"],
  [/CA\$|C\$|\bCAD\b/, "CAD"],
  [/A\$|\bAUD\b/, "AUD"],
  [/£|\bGBP\b/, "GBP"],
  [/€|\bEUR\b/, "EUR"],
  [/¥|\bJPY\b/, "JPY"],
  [/\$/, "USD"],
];

export function inferCurrencyFromDomain(hostname: string): string {
  const domain = normalizeDomain(hostname);
  if (domain.endsWith(".in")) return "INR";
  if (domain.endsWith(".co.uk") || domain.endsWith(".uk")) return "GBP";
  if (
    domain.endsWith(".de") ||
    domain.endsWith(".fr") ||
    domain.endsWith(".it") ||
    domain.endsWith(".es") ||
    domain.endsWith(".nl")
  ) {
    return "EUR";
  }
  if (domain.endsWith(".ca")) return "CAD";
  if (domain.endsWith(".co.jp") || domain.endsWith(".jp")) return "JPY";
  if (domain.endsWith(".com.au")) return "AUD";
  if (domain.endsWith(".ae")) return "AED";
  if (domain.endsWith(".sg")) return "SGD";
  return "USD";
}

/**
 * Extracts a numeric price and ISO currency code from messy storefront text.
 * Supports:
 * - US ($1,299.99)
 * - India (₹54,990, ₹1,24,990, MRP : ₹ 10 795.00, Rs. 2,499)
 * - UK (£89.99)
 * - EU (€199,99)
 */
export function parsePriceText(
  raw: string | null | undefined,
  fallbackCurrency = "USD",
): ParsedPrice | null {
  if (!raw) return null;
  const text = raw.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return null;

  let currency = fallbackCurrency;
  for (const [pattern, code] of CURRENCY_SYMBOL_PATTERNS) {
    if (pattern.test(text)) {
      currency = code;
      break;
    }
  }

  // Match numbers with commas, dots, or space thousands separators (e.g. "10 795.00")
  const match = text.match(/(\d+(?:[\s,]\d{2,3})*(?:[.,]\d+)?|\d+(?:[.,]\d+)?)/);
  if (!match) return null;

  let numStr = match[1].replace(/\s+/g, "");
  const lastComma = numStr.lastIndexOf(",");
  const lastDot = numStr.lastIndexOf(".");

  if (lastComma > -1 && lastDot > -1) {
    if (lastComma > lastDot) {
      numStr = numStr.replace(/\./g, "").replace(",", ".");
    } else {
      numStr = numStr.replace(/,/g, "");
    }
  } else if (lastComma > -1) {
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

/**
 * Checks whether an element is genuinely visible so injected badges
 * never end up trapped inside hidden/collapsed containers (e.g. Amazon .aok-hidden).
 */
export function isElementVisible(el: Element | null): boolean {
  if (!el) return false;
  if (el.closest(".aok-hidden, [hidden], .visuallyhidden, .sr-only")) {
    return false;
  }

  if (el instanceof HTMLElement) {
    if (el.style.display === "none" || el.style.visibility === "hidden") {
      return false;
    }
    const win = el.ownerDocument.defaultView;
    if (win) {
      const style = win.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") {
        return false;
      }
      // In real browsers, body has layout rects whereas jsdom returns 0 rects for everything.
      if (el.ownerDocument.body.getClientRects().length > 0) {
        return el.getClientRects().length > 0;
      }
    }
  }
  return true;
}

export function findFirstVisibleElement(
  doc: Document,
  selectors: string[],
): Element | null {
  for (const selector of selectors) {
    const matches = doc.querySelectorAll(selector);
    for (const el of matches) {
      if (isElementVisible(el)) {
        return el;
      }
    }
  }
  return null;
}
