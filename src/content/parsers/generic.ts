import { normalizeBrandString, normalizeDomain } from "../../shared/tickers";
import {
  inferCurrencyFromDomain,
  isElementVisible,
  parsePriceText,
} from "./priceUtils";
import { ParsedProductResult } from "./types";

interface JsonLdOffer {
  "@type"?: string;
  price?: string | number;
  lowPrice?: string | number;
  highPrice?: string | number;
  priceCurrency?: string;
}

interface JsonLdProduct {
  "@type"?: string | string[];
  name?: string;
  brand?: string | { name?: string };
  offers?: JsonLdOffer | JsonLdOffer[];
  hasVariant?: JsonLdProduct[];
  "@graph"?: unknown[];
}

const GENERIC_PRICE_ANCHOR_SELECTORS = [
  '[itemprop="price"]',
  '[data-testid="currentPrice-container"]',
  '[data-testid*="price" i]',
  ".Nx9bqj.CxhGGd", // Flipkart product price
  ".pdp-price", // Myntra product price
  ".product-price",
  ".price-current",
  ".current-price",
  ".sales .value",
  ".price .money",
  ".price",
];

function hasType(typeVal: unknown, target: string): boolean {
  if (typeof typeVal === "string") {
    return typeVal.toLowerCase() === target;
  }
  if (Array.isArray(typeVal)) {
    return typeVal.some(
      (t) => typeof t === "string" && t.toLowerCase() === target,
    );
  }
  return false;
}

function findProductNode(
  node: unknown,
  inherited?: { name?: string; brand?: string | { name?: string } },
): JsonLdProduct | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findProductNode(item, inherited);
      if (found) return found;
    }
    return null;
  }

  const record = node as JsonLdProduct;

  if (hasType(record["@type"], "product")) {
    return {
      ...record,
      name: record.name || inherited?.name,
      brand: record.brand || inherited?.brand,
    };
  }

  // Support Schema.org ProductGroup (used by Nike, Shopify, etc.)
  if (hasType(record["@type"], "productgroup")) {
    if (record.offers) {
      return record;
    }
    if (Array.isArray(record.hasVariant)) {
      for (const variant of record.hasVariant) {
        const found = findProductNode(variant, {
          name: record.name,
          brand: record.brand,
        });
        if (found) return found;
      }
    }
  }

  if (Array.isArray(record["@graph"])) {
    for (const child of record["@graph"]) {
      const found = findProductNode(child, inherited);
      if (found) return found;
    }
  }

  return null;
}

function extractOfferPrice(
  offers: JsonLdProduct["offers"],
  fallbackCurrency: string,
): { price: number; currency: string } | null {
  if (!offers) return null;
  const offer = Array.isArray(offers) ? offers[0] : offers;
  if (!offer) return null;

  const rawPrice = offer.price ?? offer.lowPrice ?? offer.highPrice;
  if (rawPrice === undefined || rawPrice === null) return null;

  const num =
    typeof rawPrice === "number"
      ? rawPrice
      : parsePriceText(String(rawPrice), fallbackCurrency)?.price;
  if (!num || !Number.isFinite(num) || num <= 0) return null;

  return {
    price: num,
    currency: (offer.priceCurrency || fallbackCurrency).toUpperCase(),
  };
}

function findVisiblePriceAnchor(
  doc: Document,
  fallbackCurrency: string,
  expectedPrice?: number,
): Element | null {
  for (const selector of GENERIC_PRICE_ANCHOR_SELECTORS) {
    const candidates = doc.querySelectorAll(selector);
    for (const el of candidates) {
      if (el.tagName === "META" || !isElementVisible(el)) continue;
      if (parsePriceText(el.textContent, fallbackCurrency)) {
        return el;
      }
    }
  }

  // Fallback for sites with obfuscated CSS classes (e.g. Flipkart React Native Web):
  // locate the largest visible leaf node whose parsed price matches JSON-LD's price.
  if (typeof expectedPrice === "number" && expectedPrice > 0) {
    const candidates = doc.querySelectorAll("span, div, p, strong, b");
    for (const el of candidates) {
      if (!isElementVisible(el)) continue;
      if (el.closest("del, s, strike, script, style")) continue;
      const text = el.textContent?.replace(/\s+/g, " ").trim() || "";
      if (!text || text.length > 28) continue;
      if (
        el.children.length > 0 &&
        Array.from(el.children).some((c) => c.textContent?.trim() === text)
      ) {
        continue;
      }
      const parsed = parsePriceText(text, fallbackCurrency);
      if (parsed && Math.abs(parsed.price - expectedPrice) < 0.01) {
        return el;
      }
    }
  }

  return null;
}

export function parseGenericProduct(
  doc: Document,
  url: string,
): ParsedProductResult | null {
  const parsedUrl = new URL(url);
  const retailerDomain = normalizeDomain(parsedUrl.hostname);
  const fallbackCurrency = inferCurrencyFromDomain(retailerDomain);

  // 1. Try JSON-LD Schema.org Product / ProductGroup
  const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
  for (const script of scripts) {
    try {
      const json = JSON.parse(script.textContent || "");
      const productNode = findProductNode(json);
      if (!productNode) continue;

      const offerPrice = extractOfferPrice(productNode.offers, fallbackCurrency);
      if (!offerPrice) continue;

      const rawBrand =
        typeof productNode.brand === "string"
          ? productNode.brand
          : productNode.brand?.name || null;

      const anchorElement = findVisiblePriceAnchor(
        doc,
        offerPrice.currency,
        offerPrice.price,
      );
      return {
        product: {
          title: (productNode.name || doc.title || "Product").trim(),
          price: offerPrice.price,
          currency: offerPrice.currency,
          brand: rawBrand ? normalizeBrandString(rawBrand) : null,
          retailerDomain,
          url,
        },
        anchorElement,
      };
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  // 2. Try OpenGraph / Microdata price meta tags
  const metaPrice = doc
    .querySelector(
      'meta[property="product:price:amount"], meta[property="og:price:amount"], meta[itemprop="price"]',
    )
    ?.getAttribute("content");

  const parsedMeta = parsePriceText(metaPrice, fallbackCurrency);
  const anchorElement = findVisiblePriceAnchor(doc, fallbackCurrency);

  if (parsedMeta && anchorElement) {
    const currency =
      doc
        .querySelector(
          'meta[property="product:price:currency"], meta[property="og:price:currency"], meta[itemprop="priceCurrency"]',
        )
        ?.getAttribute("content") || parsedMeta.currency;

    const title =
      doc
        .querySelector('meta[property="og:title"], h1')
        ?.getAttribute("content") ||
      doc.querySelector("h1")?.textContent?.trim() ||
      doc.title;

    const brand =
      doc
        .querySelector('meta[property="product:brand"], [itemprop="brand"]')
        ?.getAttribute("content") || null;

    return {
      product: {
        title: title.trim(),
        price: parsedMeta.price,
        currency: currency.toUpperCase(),
        brand: brand ? normalizeBrandString(brand) : null,
        retailerDomain,
        url,
      },
      anchorElement,
    };
  }

  // 3. DOM fallback for SPA e-commerce PDPs (e.g. Flipkart, Myntra, Nykaa, Croma)
  const h1Title = doc.querySelector("h1")?.textContent?.trim();
  if (h1Title && anchorElement) {
    const domPrice = parsePriceText(anchorElement.textContent, fallbackCurrency);
    if (domPrice) {
      return {
        product: {
          title: h1Title,
          price: domPrice.price,
          currency: domPrice.currency,
          brand: null,
          retailerDomain,
          url,
        },
        anchorElement,
      };
    }
  }

  return null;
}
