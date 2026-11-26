import { normalizeDomain } from "../../shared/tickers";
import { parsePriceText } from "./priceUtils";
import { ParsedProductResult } from "./types";

const APPLE_PRICE_SELECTORS = [
  '[data-autom="full-price"]',
  ".rc-prices-fullprice",
  ".as-price-currentprice",
  ".rf-pdp-prices .current_price",
  ".rf-bfe-header-price",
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

export function parseAppleProduct(
  doc: Document,
  url: string,
): ParsedProductResult | null {
  const parsedUrl = new URL(url);
  if (!isAppleDomain(parsedUrl.hostname)) return null;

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
    const el = doc.querySelector(selector);
    const candidate = parsePriceText(el?.textContent);
    if (candidate && el) {
      parsedPrice = candidate;
      anchorElement = el;
      break;
    }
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
