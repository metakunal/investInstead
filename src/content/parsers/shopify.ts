import { normalizeBrandString, normalizeDomain } from "../../shared/tickers";
import {
  findFirstVisibleElement,
  inferCurrencyFromDomain,
  isElementVisible,
  isStrikethrough,
  parsePriceText,
} from "./priceUtils";
import { ParsedProductResult } from "./types";

const SHOPIFY_PRICE_SELECTORS = [
  ".price--on-sale .price-item--sale",
  ".price__sale .price-item--sale",
  ".price__regular .price-item--regular",
  ".price-item--regular",
  "[data-product-price]",
  ".product__price",
  ".product-single__price",
  ".product-price .money",
  ".price .money",
  ".money",
];

const SHOPIFY_CART_SELECTORS = [
  ".totals__subtotal-value",
  ".cart-subtotal__price",
  "[data-cart-subtotal]",
  ".cart__subtotal",
];

const SHOPIFY_TITLE_SELECTORS = [
  ".product__title h1",
  "h1.product__title",
  "h1.product-single__title",
  ".product-title h1",
  "h1",
];

export function isShopifyStore(doc: Document): boolean {
  return Boolean(
    doc.querySelector(
      'meta[name="shopify-checkout-api-token"], meta[name="shopify-digital-wallet"], link[href*="cdn.shopify.com"], script[src*="cdn.shopify.com"], form[action*="/cart/add"], [data-shopify]',
    ),
  );
}

function extractShopifyJsonMeta(doc: Document): {
  title?: string;
  vendor?: string;
  price?: number;
} {
  const scripts = doc.querySelectorAll(
    'script[data-product-json], script#ProductJson-product-template, script[id^="ProductJson-"]',
  );
  for (const script of scripts) {
    try {
      const parsed = JSON.parse(script.textContent || "") as {
        title?: string;
        vendor?: string;
        price?: number;
        variants?: Array<{ price?: number }>;
      };
      const rawCents = parsed.price ?? parsed.variants?.[0]?.price;
      return {
        title: parsed.title,
        vendor: parsed.vendor,
        price:
          typeof rawCents === "number" && Number.isFinite(rawCents) && rawCents > 0
            ? rawCents / 100
            : undefined,
      };
    } catch {
      // Ignore invalid JSON blocks
    }
  }
  return {};
}

export function parseShopifyProduct(
  doc: Document,
  url: string,
): ParsedProductResult | null {
  if (!isShopifyStore(doc)) return null;

  const parsedUrl = new URL(url);
  const domain = normalizeDomain(parsedUrl.hostname);
  const fallbackCurrency = inferCurrencyFromDomain(domain);

  if (parsedUrl.pathname.replace(/\/+$/, "").endsWith("/cart")) {
    const cartAnchor = findFirstVisibleElement(doc, SHOPIFY_CART_SELECTORS);
    const cartPrice = cartAnchor
      ? parsePriceText(cartAnchor.textContent, fallbackCurrency)
      : null;
    if (cartPrice) {
      return {
        product: {
          title: "Shopping Cart",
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

  const isPdp =
    parsedUrl.pathname.includes("/products/") ||
    Boolean(doc.querySelector('form[action*="/cart/add"]'));
  if (!isPdp) return null;

  const jsonMeta = extractShopifyJsonMeta(doc);

  let title = "";
  for (const selector of SHOPIFY_TITLE_SELECTORS) {
    const text = doc.querySelector(selector)?.textContent?.trim();
    if (text) {
      title = text;
      break;
    }
  }
  if (!title) {
    title = (jsonMeta.title || doc.title || "Product").trim();
  }

  let anchorElement: Element | null = null;
  let parsedPrice = null;

  for (const selector of SHOPIFY_PRICE_SELECTORS) {
    const matches = doc.querySelectorAll(selector);
    for (const el of matches) {
      if (!isElementVisible(el) || isStrikethrough(el)) continue;
      if (el.closest(".price__compare, .price-item--compare, .compare-at-price")) {
        continue;
      }
      const candidate = parsePriceText(el.textContent, fallbackCurrency);
      if (candidate) {
        parsedPrice = candidate;
        anchorElement = el;
        break;
      }
    }
    if (parsedPrice) break;
  }

  // Fallback to Shopify OpenGraph / embedded JSON price
  if (!parsedPrice) {
    const metaPrice = doc
      .querySelector(
        'meta[property="product:price:amount"], meta[property="og:price:amount"]',
      )
      ?.getAttribute("content");
    const metaParsed = parsePriceText(metaPrice, fallbackCurrency);
    if (metaParsed) {
      parsedPrice = metaParsed;
    } else if (jsonMeta.price) {
      parsedPrice = { price: jsonMeta.price, currency: fallbackCurrency };
    }
    if (parsedPrice && !anchorElement) {
      anchorElement = findFirstVisibleElement(doc, [
        '[itemprop="price"]',
        '[data-testid*="price" i]',
        ".price",
      ]);
    }
  }

  if (!parsedPrice) return null;

  const metaCurrency = doc
    .querySelector(
      'meta[property="product:price:currency"], meta[property="og:price:currency"]',
    )
    ?.getAttribute("content");
  if (metaCurrency) {
    parsedPrice.currency = metaCurrency.toUpperCase();
  }

  const rawBrand =
    jsonMeta.vendor ||
    doc
      .querySelector('.product__vendor, .product-single__vendor, [itemprop="brand"]')
      ?.textContent?.trim() ||
    doc
      .querySelector('meta[property="product:brand"]')
      ?.getAttribute("content") ||
    null;

  return {
    product: {
      title,
      price: parsedPrice.price,
      currency: parsedPrice.currency,
      brand: rawBrand ? normalizeBrandString(rawBrand) : null,
      retailerDomain: domain,
      url,
    },
    anchorElement,
  };
}
