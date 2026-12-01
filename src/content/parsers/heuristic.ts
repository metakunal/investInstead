import { normalizeBrandString, normalizeDomain } from "../../shared/tickers";
import {
  hasExplicitCurrencyToken,
  inferCurrencyFromDomain,
  isElementVisible,
  isStrikethrough,
  parsePriceText,
} from "./priceUtils";
import { ParsedProductResult } from "./types";

const BUY_CTA_REGEX =
  /\b(add\s+to\s+(?:cart|bag|basket|trolley)|buy\s+now|order\s+now)\b/i;

const EXCLUDED_PRICE_CONTEXT_REGEX =
  /\b(emi|per\s*month|\/mo\b|monthly|installments?|you\s+save|save\s+[₹$£€]|cashback|coupon|\d+%\s*off)\b/i;

const MAX_PRICE_ELEMENT_CHARS = 48;

interface PriceCandidate {
  el: Element;
  price: number;
  currency: string;
  score: number;
}

function findPrimaryBuyCta(doc: Document): Element | null {
  const candidates = doc.querySelectorAll(
    'button, input[type="submit"], input[type="button"], [role="button"], div[tabindex="0"], a[class*="btn" i], a[class*="button" i]',
  );

  for (const el of candidates) {
    if (!isElementVisible(el)) continue;
    if ((el as HTMLButtonElement).disabled) continue;

    const label =
      el instanceof HTMLInputElement ? el.value : el.textContent || "";
    const trimmed = label.replace(/\s+/g, " ").trim();
    if (trimmed.length > 40) continue;

    if (BUY_CTA_REGEX.test(trimmed)) {
      return el;
    }
  }
  return null;
}

/**
 * Walks up from the buy CTA to find the product summary/buybox container
 * containing both the CTA and at least one currency-tagged price (or the H1).
 */
function findProductContainer(
  doc: Document,
  cta: Element,
  h1: Element,
): Element {
  let current: Element | null = cta.parentElement;
  let steps = 0;

  while (current && current !== doc.body && steps < 6) {
    if (current.contains(h1)) {
      return current;
    }
    const text = current.textContent || "";
    if (hasExplicitCurrencyToken(text) && current.querySelectorAll("*").length >= 3) {
      // Keep walking slightly if h1 is close above (within 2 more steps)
      let probe: Element | null = current.parentElement;
      for (let i = 0; i < 2 && probe && probe !== doc.body; i++) {
        if (probe.contains(h1)) return probe;
        probe = probe.parentElement;
      }
      return current;
    }
    current = current.parentElement;
    steps++;
  }

  return doc.querySelector("main") || doc.body;
}

function getElementFontSize(el: Element): number {
  if (!(el instanceof HTMLElement)) return 14;
  const win = el.ownerDocument.defaultView;
  if (!win) return 14;
  const size = Number.parseFloat(win.getComputedStyle(el).fontSize);
  return Number.isFinite(size) ? size : 14;
}

function getElementFontWeight(el: Element): number {
  if (!(el instanceof HTMLElement)) return 400;
  const win = el.ownerDocument.defaultView;
  if (!win) return 400;
  const raw = win.getComputedStyle(el).fontWeight;
  if (raw === "bold") return 700;
  const num = Number.parseInt(raw, 10);
  return Number.isFinite(num) ? num : 400;
}

function scorePriceCandidate(
  el: Element,
  cta: Element,
  text: string,
): number {
  let score = getElementFontSize(el) * 2;
  if (getElementFontWeight(el) >= 600) {
    score += 10;
  }
  // Prefer compact leaf-like price elements over large wrapper blocks
  score -= Math.min(text.length, MAX_PRICE_ELEMENT_CHARS) * 0.5;
  if (el.children.length === 0) {
    score += 12;
  } else if (el.children.length <= 2) {
    score += 6;
  }

  // Prefer prices appearing before the Add-to-Cart button in document order
  const pos = el.compareDocumentPosition(cta);
  if (pos & Node.DOCUMENT_POSITION_FOLLOWING) {
    score += 15;
  }

  return score;
}

/**
 * Universal fallback for any e-commerce PDP (India & USA):
 * requires a visible product H1 + visible Add-to-Cart/Buy-Now CTA, then picks
 * the highest-scoring non-strikethrough currency price near the CTA.
 */
export function parseHeuristicProduct(
  doc: Document,
  url: string,
): ParsedProductResult | null {
  const h1 = doc.querySelector("h1");
  const title = h1?.textContent?.replace(/\s+/g, " ").trim() || "";
  if (!h1 || !isElementVisible(h1) || title.length < 3 || title.length > 220) {
    return null;
  }

  const cta = findPrimaryBuyCta(doc);
  if (!cta) return null;

  const parsedUrl = new URL(url);
  const domain = normalizeDomain(parsedUrl.hostname);
  const fallbackCurrency = inferCurrencyFromDomain(domain);
  const scope = findProductContainer(doc, cta, h1);

  const elements = scope.querySelectorAll("span, div, p, strong, b, ins");
  let best: PriceCandidate | null = null;

  for (const el of elements) {
    if (!isElementVisible(el) || isStrikethrough(el)) continue;

    const text = el.textContent?.replace(/\s+/g, " ").trim() || "";
    if (!text || text.length > MAX_PRICE_ELEMENT_CHARS) continue;
    if (!hasExplicitCurrencyToken(text)) continue;
    if (EXCLUDED_PRICE_CONTEXT_REGEX.test(text)) continue;

    // Avoid parent container if a child already encapsulates the exact same price text
    if (
      el.children.length > 0 &&
      Array.from(el.children).some(
        (child) =>
          hasExplicitCurrencyToken(child.textContent) &&
          child.textContent?.trim() === text,
      )
    ) {
      continue;
    }

    const parsed = parsePriceText(text, fallbackCurrency);
    if (!parsed || parsed.price < 1 || parsed.price > 10_000_000) continue;

    const score = scorePriceCandidate(el, cta, text);
    if (!best || score > best.score) {
      best = {
        el,
        price: parsed.price,
        currency: parsed.currency,
        score,
      };
    }
  }

  if (!best) return null;

  const rawBrand =
    doc
      .querySelector('[itemprop="brand"], meta[property="product:brand"]')
      ?.getAttribute("content") ||
    doc.querySelector('[itemprop="brand"]')?.textContent?.trim() ||
    null;

  return {
    product: {
      title,
      price: best.price,
      currency: best.currency,
      brand: rawBrand ? normalizeBrandString(rawBrand) : null,
      retailerDomain: domain,
      url,
    },
    anchorElement: best.el,
  };
}
