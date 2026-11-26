import { normalizeDomain } from "../../shared/tickers";
import {
  inferCurrencyFromDomain,
  isElementVisible,
  parsePriceText,
} from "./priceUtils";
import { ParsedProductResult } from "./types";

// Full-price selectors MUST precede financing/EMI selectors
const APPLE_PRICE_SELECTORS = [
  '[data-autom="full-price"]',
  ".rc-prices-fullprice",
  ".as-pricepoint-fullprice-comparative",
  ".as-pricepoint-mrp",
  ".as-price-fullprice",
  ".rf-pdp-prices .current_price",
  ".rf-bfe-header-price",
  ".as-price-currentprice:not(.as-price-financing)",
  ".rc-prices-currentprice",
];

const APPLE_TITLE_SELECTORS = [
  'h1[data-autom="productTitle"]',
  "h1.rf-pdp-title",
  "h1.rf-bfe-header-title",
  "h1.fwl",
  "main h1",
];

export function isAppleDomain(hostname: string): boolean {
  const domain = normalizeDomain(hostname);
  return domain === "apple.com" || domain.endsWith(".apple.com");
}

function inferAppleCurrency(url: URL): string {
  const path = url.pathname.toLowerCase();
  if (path.startsWith("/in/")) return "INR";
  if (path.startsWith("/uk/")) return "GBP";
  if (
    path.startsWith("/de/") ||
    path.startsWith("/fr/") ||
    path.startsWith("/it/") ||
    path.startsWith("/es/")
  ) {
    return "EUR";
  }
  if (path.startsWith("/ca/")) return "CAD";
  if (path.startsWith("/au/")) return "AUD";
  if (path.startsWith("/jp/")) return "JPY";
  return inferCurrencyFromDomain(url.hostname);
}

export function parseAppleProduct(
  doc: Document,
  url: string,
): ParsedProductResult | null {
  const parsedUrl = new URL(url);
  if (!isAppleDomain(parsedUrl.hostname)) return null;

  const fallbackCurrency = inferAppleCurrency(parsedUrl);

  let title = "";
  for (const selector of APPLE_TITLE_SELECTORS) {
    const el = doc.querySelector(selector);
    const text = el?.textContent?.trim();
    if (text) {
      title = text;
      break;
    }
  }
  if (!title) {
    title = doc.title.replace(/\s*-\s*Apple.*$/i, "").trim();
  }

  let anchorElement: Element | null = null;
  let parsedPrice = null;

  for (const selector of APPLE_PRICE_SELECTORS) {
    const matches = doc.querySelectorAll(selector);
    for (const el of matches) {
      if (!isElementVisible(el)) continue;
      // Guard against Apple India EMI text like "From ₹15690.00 with EMI"
      const text = el.textContent || "";
      if (/\bwith\s+emi\b|\b\/mo\.?\b/i.test(text) && !/\bor\b/i.test(text)) {
        continue;
      }
      const candidate = parsePriceText(text, fallbackCurrency);
      if (candidate) {
        parsedPrice = candidate;
        anchorElement = el;
        break;
      }
    }
    if (parsedPrice) break;
  }

  if (!parsedPrice) return null;

  return {
    product: {
      title: title || "Apple Product",
      price: parsedPrice.price,
      currency: parsedPrice.currency,
      brand: "Apple",
      retailerDomain: "apple.com",
      url,
    },
    anchorElement,
  };
}
