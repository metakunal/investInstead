import { describe, expect, it } from "vitest";
import { normalizeBrandString, resolveTicker } from "../src/shared/tickers";

describe("normalizeBrandString", () => {
  it("strips Amazon storefront prefixes and suffixes", () => {
    expect(normalizeBrandString("Visit the Sony Store")).toBe("sony");
    expect(normalizeBrandString("Brand: Logitech")).toBe("logitech");
    expect(normalizeBrandString("Apple Inc.")).toBe("apple");
  });
});

describe("resolveTicker", () => {
  it("matches explicit brand first", () => {
    const res = resolveTicker({
      brand: "Visit the Nike Store",
      title: "Running Shoes",
      retailerDomain: "amazon.com",
    });
    expect(res).toEqual({
      ticker: "NKE",
      companyName: "NIKE, Inc.",
      matchedVia: "brand",
    });
  });

  it("infers brand from product title when brand field is missing", () => {
    const res = resolveTicker({
      brand: null,
      title: "Sony WH-1000XM5 Wireless Headphones",
      retailerDomain: "bestbuy.com",
    });
    expect(res.ticker).toBe("SONY");
    expect(res.matchedVia).toBe("brand");
  });

  it("falls back to retailer ticker when brand is unlisted or generic", () => {
    const res = resolveTicker({
      brand: "Generic Cable Co",
      title: "Braided USB-C Cable 6ft",
      retailerDomain: "www.amazon.com",
    });
    expect(res.ticker).toBe("AMZN");
    expect(res.matchedVia).toBe("retailer");

    const amazonIn = resolveTicker({
      brand: "Local Seller",
      title: "Stainless Steel Bottle",
      retailerDomain: "www.amazon.in",
    });
    expect(amazonIn.ticker).toBe("AMZN");
    expect(amazonIn.matchedVia).toBe("retailer");
  });

  it("falls back to S&P 500 index ETF when neither brand nor retailer is public", () => {
    const res = resolveTicker({
      brand: "Local Artisan Studio",
      title: "Handmade Ceramic Mug",
      retailerDomain: "my-local-shop.example",
    });
    expect(res.ticker).toBe("VOO");
    expect(res.matchedVia).toBe("index");
  });

  it("respects custom fallback index ticker", () => {
    const res = resolveTicker({
      brand: null,
      title: "Custom Desk Mat",
      retailerDomain: "indie-desk.example",
      fallbackTicker: "QQQ",
    });
    expect(res.ticker).toBe("QQQ");
    expect(res.matchedVia).toBe("index");
  });
});
