import { normalizeBrandString, normalizeDomain } from "../../shared/tickers";
import {
  findFirstVisibleElement,
  inferCurrencyFromDomain,
  isElementVisible,
  parsePriceText,
} from "./priceUtils";
import { ParsedProductResult } from "./types";

const AMAZON_PRICE_CONTAINERS = [
  "#corePriceDisplay_desktop_feature_div .priceToPay",
  "#corePrice_feature_div .priceToPay",
  "#apex_offerDisplay_desktop .priceToPay",
  "#apex_desktop .priceToPay",
  "#apex_desktop .apexPriceToPay",
  "#centerCol .priceToPay",
  "#ppd .priceToPay",
  "#corePriceDisplay_desktop_feature_div .a-price:not(.a-text-price):not([data-a-strike='true'])",
  "#corePrice_feature_div .a-price:not(.a-text-price):not([data-a-strike='true'])",
  "#apex_offerDisplay_desktop .a-price:not(.a-text-price):not([data-a-strike='true'])",
  "#apex_desktop .a-price:not(.a-text-price):not([data-a-strike='true'])",
  "#tmmSwatches .swatchElement.selected .a-color-price",
  "#tmmSwatches .swatchElement.selected .slot-price",
  "#kindle-price",
  "#priceblock_dealprice",
  "#priceblock_saleprice",
  "#priceblock_ourprice",
  "#price_inside_buybox",
  "#newBuyBoxPrice",
  "#sns-base-price",
];

const AMAZON_CART_SELECTORS = [
  "#sc-subtotal-amount-buybox .sc-price",
  "#sc-subtotal-amount-activecart .sc-price",
  "#sc-subtotal-amount-buybox",
];

export function isAmazonDomain(hostname: string): boolean {
  const domain = normalizeDomain(hostname);
  return /(^|\.)amazon\.(com|co\.uk|ca|de|fr|it|es|in|co\.jp|com\.au|ae|sg|com\.br|com\.mx)$/.test(
    domain,
  );
}

function extractAmazonPriceFromElement(
  el: Element,
  fallbackCurrency: string,
): { price: number; currency: string } | null {
  // Prefer non-empty .a-offscreen when present
  const offscreen = el.querySelector(".a-offscreen")?.textContent?.trim();
  if (offscreen) {
    const parsed = parsePriceText(offscreen, fallbackCurrency);
    if (parsed) return parsed;
  }

  // Amazon.in frequently leaves .a-offscreen blank and splits into symbol + whole + fraction
  const whole = el.querySelector(".a-price-whole")?.textContent?.trim();
  if (whole) {
    const symbol = el.querySelector(".a-price-symbol")?.textContent?.trim() || "";
    const fraction =
      el.querySelector(".a-price-fraction")?.textContent?.trim() || "";
    const combined = fraction
      ? `${symbol}${whole.replace(/\.$/, "")}.${fraction}`
      : `${symbol}${whole.replace(/\.$/, "")}`;
    const parsed = parsePriceText(combined, fallbackCurrency);
    if (parsed) return parsed;
  }

  return parsePriceText(el.textContent, fallbackCurrency);
}

export function parseAmazonProduct(
  doc: Document,
  url: string,
): ParsedProductResult | null {
  const parsedUrl = new URL(url);
  if (!isAmazonDomain(parsedUrl.hostname)) return null;

  const domain = normalizeDomain(parsedUrl.hostname);
  const fallbackCurrency = inferCurrencyFromDomain(domain);

  // Check if user is on Amazon Cart page
  if (parsedUrl.pathname.includes("/cart")) {
    const cartAnchor = findFirstVisibleElement(doc, AMAZON_CART_SELECTORS);
    const cartPrice = cartAnchor
      ? parsePriceText(cartAnchor.textContent, fallbackCurrency)
      : null;
    if (cartPrice) {
      return {
        product: {
          title: "Amazon Shopping Cart",
          price: cartPrice.price,
          currency: cartPrice.currency,
          brand: null,
          retailerDomain: domain,
          url,
        },
        anchorElement: cartAnchor,
      };
    }
  }

  const titleEl = doc.querySelector(
    "#productTitle, #ebooksProductTitle, #title, h1#title",
  );
  const title = titleEl?.textContent?.trim() || "";
  if (!title) return null;

  let extractedPrice: { price: number; currency: string } | null = null;
  let anchorElement: Element | null = null;

  // 1. Look for visible price elements first
  for (const selector of AMAZON_PRICE_CONTAINERS) {
    const matches = doc.querySelectorAll(selector);
    for (const el of matches) {
      if (!isElementVisible(el)) continue;
      const parsed = extractAmazonPriceFromElement(el, fallbackCurrency);
      if (parsed) {
        extractedPrice = parsed;
        anchorElement = el;
        break;
      }
    }
    if (extractedPrice) break;
  }

  // 2. Fallback to Amazon's hidden twister price input (present on almost all modern Amazon PDPs)
  if (!extractedPrice) {
    const hiddenInput = doc.querySelector(
      "#twister-plus-price-data-price",
    ) as HTMLInputElement | null;
    const rawVal = hiddenInput?.value || hiddenInput?.getAttribute("value");
    if (rawVal) {
      const unit =
        (
          doc.querySelector(
            "#twister-plus-price-data-price-unit",
          ) as HTMLInputElement | null
        )?.value || "";
      const parsed = parsePriceText(`${unit}${rawVal}`, fallbackCurrency);
      if (parsed) {
        extractedPrice = parsed;
        anchorElement = findFirstVisibleElement(doc, [
          "#corePriceDisplay_desktop_feature_div",
          "#corePrice_feature_div",
          "#apex_desktop",
        ]);
      }
    }
  }

  if (!extractedPrice) return null;

  const bylineEl = doc.querySelector("#bylineInfo, #brand");
  const rawBrand = bylineEl?.textContent?.trim() || null;
  const brand = rawBrand ? normalizeBrandString(rawBrand) : null;

  return {
    product: {
      title,
      price: extractedPrice.price,
      currency: extractedPrice.currency,
      brand,
      retailerDomain: domain,
      url,
    },
    anchorElement,
  };
}
