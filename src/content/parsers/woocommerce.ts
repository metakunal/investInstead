import { normalizeBrandString, normalizeDomain } from "../../shared/tickers";
import {
  findFirstVisibleElement,
  inferCurrencyFromDomain,
  isElementVisible,
  isStrikethrough,
  parsePriceText,
} from "./priceUtils";
import { ParsedProductResult } from "./types";

const WOO_PRICE_SELECTORS = [
  ".woocommerce-variation-price .price ins .woocommerce-Price-amount",
  ".woocommerce-variation-price .price .woocommerce-Price-amount",
  ".summary .price ins .woocommerce-Price-amount",
  ".summary .price .woocommerce-Price-amount",
  ".product .price ins .woocommerce-Price-amount",
  ".product .price .woocommerce-Price-amount",
  ".woocommerce-Price-amount",
];

const WOO_CART_SELECTORS = [
  ".cart_totals .order-total .woocommerce-Price-amount",
  ".cart_totals .cart-subtotal .woocommerce-Price-amount",
];

export function isWooCommerceStore(doc: Document): boolean {
  if (doc.body?.classList.contains("woocommerce")) return true;
  if (doc.querySelector('meta[name="generator"][content*="WooCommerce" i]')) {
    return true;
  }
  return Boolean(
    doc.querySelector(".woocommerce-Price-amount, .single_add_to_cart_button"),
  );
}

export function parseWooCommerceProduct(
  doc: Document,
  url: string,
): ParsedProductResult | null {
  if (!isWooCommerceStore(doc)) return null;

  const parsedUrl = new URL(url);
  const domain = normalizeDomain(parsedUrl.hostname);
  const fallbackCurrency = inferCurrencyFromDomain(domain);

  if (
    doc.body?.classList.contains("woocommerce-cart") ||
    parsedUrl.pathname.replace(/\/+$/, "").endsWith("/cart")
  ) {
    const cartAnchor = findFirstVisibleElement(doc, WOO_CART_SELECTORS);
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
    doc.body?.classList.contains("single-product") ||
    Boolean(doc.querySelector("form.cart .single_add_to_cart_button, button[name='add-to-cart']"));
  if (!isPdp) return null;

  const title =
    doc
      .querySelector(".product_title, h1.entry-title, h1")
      ?.textContent?.trim() ||
    doc.title ||
    "Product";

  let anchorElement: Element | null = null;
  let parsedPrice = null;

  for (const selector of WOO_PRICE_SELECTORS) {
    const matches = doc.querySelectorAll(selector);
    for (const el of matches) {
      if (!isElementVisible(el) || isStrikethrough(el)) continue;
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

  const rawBrand =
    doc
      .querySelector('.pwb-single-product-brands a, [itemprop="brand"]')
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
