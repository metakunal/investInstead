import { parseAmazonProduct } from "./amazon";
import { parseAppleProduct } from "./apple";
import { parseGenericProduct } from "./generic";
import { parseHeuristicProduct } from "./heuristic";
import { parseNikeProduct } from "./nike";
import { parseShopifyProduct } from "./shopify";
import { ParsedProductResult } from "./types";
import { parseWooCommerceProduct } from "./woocommerce";

export type { ParsedProductResult };

/**
 * Runs dedicated site parsers (Amazon, Apple, Nike), then platform adapters
 * (Shopify, WooCommerce), then Schema.org/OpenGraph, and finally the universal
 * Buy-Button + Dominant Price heuristic.
 */
export function parseProductFromDocument(
  doc: Document,
  url: string,
): ParsedProductResult | null {
  return (
    parseAmazonProduct(doc, url) ||
    parseAppleProduct(doc, url) ||
    parseNikeProduct(doc, url) ||
    parseShopifyProduct(doc, url) ||
    parseWooCommerceProduct(doc, url) ||
    parseGenericProduct(doc, url) ||
    parseHeuristicProduct(doc, url)
  );
}
