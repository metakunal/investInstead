import { normalizeBrandString, normalizeDomain } from "../../shared/tickers";
import { parsePriceText } from "./priceUtils";
import { ParsedProductResult } from "./types";

interface JsonLdProduct {
  "@type"?: string | string[];
  name?: string;
  brand?: string | { name?: string };
  offers?:
    | {
        price?: string | number;
        lowPrice?: string | number;
        priceCurrency?: string;
      }
    | Array<{
        price?: string | number;
        lowPrice?: string | number;
        priceCurrency?: string;
      }>;
  "@graph"?: unknown[];
}

const GENERIC_PRICE_ANCHOR_SELECTORS = [
  '[itemprop="price"]',
  '[data-testid*="price" i]',
  ".product-price",
  ".price-current",
  ".current-price",
  ".sales .value",
  ".price .money",
  ".price",
];

function isProductType(typeVal: unknown): boolean {
  if (typeof typeVal === "string") {
    return typeVal.toLowerCase() === "product";
  }
  if (Array.isArray(typeVal)) {
    return typeVal.some(
      (t) => typeof t === "string" && t.toLowerCase() === "product",
    );
  }
  return false;
}

function findProductNode(node: unknown): JsonLdProduct | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findProductNode(item);
      if (found) return found;
    }
    return null;
  }

  const record = node as JsonLdProduct;
  if (isProductType(record["@type"])) {
    return record;
  }

  if (Array.isArray(record["@graph"])) {
    for (const child of record["@graph"]) {
      const found = findProductNode(child);
      if (found) return found;
    }
  }

  return null;
}

function extractOfferPrice(
  offers: JsonLdProduct["offers"],
): { price: number; currency: string } | null {
  if (!offers) return null;
  const offer = Array.isArray(offers) ? offers[0] : offers;
  if (!offer) return null;

  const rawPrice = offer.price ?? offer.lowPrice;
  if (rawPrice === undefined || rawPrice === null) return null;

  const num =
    typeof rawPrice === "number"
      ? rawPrice
      : parsePriceText(String(rawPrice))?.price;
  if (!num || !Number.isFinite(num) || num <= 0) return null;

  return {
    price: num,
    currency: offer.priceCurrency || "USD",
  };
}

function findVisiblePriceAnchor(doc: Document): Element | null {
  for (const selector of GENERIC_PRICE_ANCHOR_SELECTORS) {
    const candidates = doc.querySelectorAll(selector);
    for (const el of candidates) {
      if (el.tagName === "META") continue;
      if (parsePriceText(el.textContent)) {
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

  // 1. Try JSON-LD Schema.org Product
  const scripts = doc.querySelectorAll('script[type="application/ld+json"]');
  for (const script of scripts) {
    try {
      const json = JSON.parse(script.textContent || "");
      const productNode = findProductNode(json);
      if (!productNode) continue;

      const offerPrice = extractOfferPrice(productNode.offers);
      if (!offerPrice) continue;

      const rawBrand =
        typeof productNode.brand === "string"
          ? productNode.brand
          : productNode.brand?.name || null;

      const anchorElement = findVisiblePriceAnchor(doc);
      // Only show on generic sites if we found an explicit price anchor element or clear Product schema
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

  const parsedMeta = parsePriceText(metaPrice);
  const anchorElement = findVisiblePriceAnchor(doc);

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
        currency,
        brand: brand ? normalizeBrandString(brand) : null,
        retailerDomain,
        url,
      },
      anchorElement,
    };
  }

  return null;
}
