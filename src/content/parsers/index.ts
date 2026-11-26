import { parseAmazonProduct } from "./amazon";
import { parseAppleProduct } from "./apple";
import { parseGenericProduct } from "./generic";
import { parseNikeProduct } from "./nike";
import { ParsedProductResult } from "./types";

export type { ParsedProductResult };

/**
 * Runs dedicated site parsers first (Amazon, Apple, Nike), then falls back to Schema.org / OpenGraph / DOM.
 */
export function parseProductFromDocument(
  doc: Document,
  url: string,
): ParsedProductResult | null {
  return (
    parseAmazonProduct(doc, url) ||
    parseAppleProduct(doc, url) ||
    parseNikeProduct(doc, url) ||
    parseGenericProduct(doc, url)
  );
}
