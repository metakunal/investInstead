import { normalizeBrandString, normalizeDomain } from "../../shared/tickers";
import { parsePriceText } from "./priceUtils";
import { ParsedProductResult } from "./types";

const AMAZON_PRICE_SELECTORS = [
  "#corePriceDisplay_desktop_feature_div .a-price:not(.a-text-price) .a-offscreen",
  "#corePrice_feature_div .a-price:not(.a-text-price) .a-offscreen",
  "#corePriceDisplay_desktop_feature_div .priceToPay",
  "#corePrice_feature_div .priceToPay",
  "#apex_desktop .apexPriceToPay .a-offscreen",
  "#priceblock_dealprice",
  "#priceblock_ourprice",
  "#price_inside_buybox",
  "#newBuyBoxPrice",
];

const AMAZON_ANCHOR_SELECTORS = [
  "#corePriceDisplay_desktop_feature_div .priceToPay",
  "#corePriceDisplay_desktop_feature_div .a-price:not(.a-text-price)",
  "#corePrice_feature_div .priceToPay",
  "#corePrice_feature_div .a-price:not(.a-text-price)",
  "#apex_desktop .apexPriceToPay",
  "#priceblock_ourprice",
  "#price_inside_buybox",
];

export function isAmazonDomain(hostname: string): boolean {
  const domain = normalizeDomain(hostname);
  return /(^|\.)amazon\.(com|co\.uk|ca|de|fr|it|es|in|co\.jp|com\.au)$/.test(
    domain,
  );
}

export function parseAmazonProduct(
  doc: Document,
  url: string,
): ParsedProductResult | null {
  const parsedUrl = new URL(url);
  if (!isAmazonDomain(parsedUrl.hostname)) return null;

  const titleEl = doc.querySelector("#productTitle");
  const title = titleEl?.textContent?.trim() || "";
  if (!title) return null;

  let priceText: string | null = null;
  for (const selector of AMAZON_PRICE_SELECTORS) {
    const el = doc.querySelector(selector);
    const candidate = el?.textContent?.trim();
    if (candidate && parsePriceText(candidate)) {
      priceText = candidate;
      break;
    }
  }

  const parsedPrice = parsePriceText(priceText);
  if (!parsedPrice) return null;

  let anchorElement: Element | null = null;
  for (const selector of AMAZON_ANCHOR_SELECTORS) {
    const el = doc.querySelector(selector);
    if (el) {
      anchorElement = el;
      break;
    }
  }

  const bylineEl = doc.querySelector("#bylineInfo, #brand");
  const rawBrand = bylineEl?.textContent?.trim() || null;
  const brand = rawBrand ? normalizeBrandString(rawBrand) : null;

  return {
    product: {
      title,
      price: parsedPrice.price,
      currency: parsedPrice.currency,
      brand,
      retailerDomain: normalizeDomain(parsedUrl.hostname),
      url,
    },
    anchorElement,
  };
}
