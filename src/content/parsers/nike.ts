import { normalizeDomain } from "../../shared/tickers";
import {
  findFirstVisibleElement,
  inferCurrencyFromDomain,
  isElementVisible,
  parsePriceText,
} from "./priceUtils";
import { ParsedProductResult } from "./types";

const NIKE_PRICE_SELECTORS = [
  '[data-testid="currentPrice-container"]',
  '[data-lu-target="price"]',
  '[data-testid="product-price"]',
  "#price-container",
  ".product-price",
];

const NIKE_TITLE_SELECTORS = [
  '[data-testid="product_title"]',
  "#pdp_product_title",
  'h1[data-test="product-title"]',
  "h1",
];

const NIKE_CART_SELECTORS = [
  '[data-testid="cart-subtotal"]',
  '[data-attr="cart-subtotal"]',
  '[data-testid="order-summary-total"]',
];

export function isNikeDomain(hostname: string): boolean {
  const domain = normalizeDomain(hostname);
  return (
    domain === "nike.com" ||
    domain.endsWith(".nike.com") ||
    domain === "nike.in" ||
    domain.endsWith(".nike.in")
  );
}

function inferNikeCurrency(url: URL): string {
  const path = url.pathname.toLowerCase();
  if (url.hostname.endsWith(".in") || path.startsWith("/in/")) return "INR";
  if (path.startsWith("/gb/")) return "GBP";
  if (
    path.startsWith("/de/") ||
    path.startsWith("/fr/") ||
    path.startsWith("/it/") ||
    path.startsWith("/es/") ||
    path.startsWith("/nl/")
  ) {
    return "EUR";
  }
  if (path.startsWith("/ca/")) return "CAD";
  if (path.startsWith("/au/")) return "AUD";
  if (path.startsWith("/jp/")) return "JPY";
  return inferCurrencyFromDomain(url.hostname);
}

export function parseNikeProduct(
  doc: Document,
  url: string,
): ParsedProductResult | null {
  const parsedUrl = new URL(url);
  if (!isNikeDomain(parsedUrl.hostname)) return null;

  const domain = normalizeDomain(parsedUrl.hostname);
  const fallbackCurrency = inferNikeCurrency(parsedUrl);

  // Cart page support
  if (parsedUrl.pathname.includes("/cart")) {
    const cartEl = findFirstVisibleElement(doc, NIKE_CART_SELECTORS);
    const cartPrice = cartEl
      ? parsePriceText(cartEl.textContent, fallbackCurrency)
      : null;
    if (cartPrice) {
      return {
        product: {
          title: "Nike Shopping Bag",
          price: cartPrice.price,
          currency: cartPrice.currency,
          brand: "Nike",
          retailerDomain: domain,
          url,
        },
        anchorElement: cartEl,
      };
    }
  }

  let title = "";
  for (const selector of NIKE_TITLE_SELECTORS) {
    const el = doc.querySelector(selector);
    const text = el?.textContent?.trim();
    if (text) {
      title = text;
      break;
    }
  }

  // Try visible DOM price first (works reliably across Next.js SPA transitions & nike.com/in)
  let anchorElement: Element | null = null;
  let parsedPrice = null;

  for (const selector of NIKE_PRICE_SELECTORS) {
    const matches = doc.querySelectorAll(selector);
    for (const el of matches) {
      if (!isElementVisible(el)) continue;
      const candidate = parsePriceText(el.textContent, fallbackCurrency);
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
      title: title || doc.title.replace(/\s*\|\s*Nike.*$/i, "").trim() || "Nike Product",
      price: parsedPrice.price,
      currency: parsedPrice.currency,
      brand: "Nike",
      retailerDomain: domain,
      url,
    },
    anchorElement,
  };
}
