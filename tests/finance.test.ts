import { describe, expect, it } from "vitest";
import {
  calculateCAGR,
  calculateFutureValue,
  calculateOpportunityCost,
  formatCurrency,
  formatShares,
  summarizePiggyBankByCurrency,
} from "../src/shared/finance";

describe("finance calculations", () => {
  it("calculates CAGR accurately", () => {
    const cagr = calculateCAGR(100, 200, 5);
    expect(cagr).toBeCloseTo(0.148698, 4);
  });

  it("calculates compounded future value accurately", () => {
    const fv = calculateFutureValue(100, 0.1, 10);
    expect(fv).toBeCloseTo(259.374, 2);
  });

  it("computes fractional shares, historical anchor, and future projections", () => {
    const res = calculateOpportunityCost({
      price: 150,
      productCurrency: "USD",
      fxRateToProductCurrency: 1,
      matchedVia: "brand",
      stock: {
        ticker: "AAPL",
        companyName: "Apple Inc.",
        currentPrice: 200,
        currency: "USD",
        price5YearsAgo: 100,
        cagr5Year: calculateCAGR(100, 200, 5), // ~14.87%
        fetchedAt: Date.now(),
      },
    });

    expect(res.fractionalShares).toBeCloseTo(0.75, 4);
    expect(res.historicalAnchor5Y).toBeCloseTo(300, 2);
    expect(res.historicalGainPct).toBeCloseTo(100, 2);
    expect(res.projectionRateAdjusted).toBe(false);
    expect(res.future5Y).toBeCloseTo(300, 1);
    expect(res.future10Y).toBeCloseTo(600, 1);
  });

  it("converts INR product price accurately against USD stock quote", () => {
    const res = calculateOpportunityCost({
      price: 86000, // ₹86,000
      productCurrency: "INR",
      fxRateToProductCurrency: 86, // 1 USD = 86 INR => ₹86,000 = $1,000 USD
      matchedVia: "brand",
      stock: {
        ticker: "AAPL",
        companyName: "Apple Inc.",
        currentPrice: 200, // $200 USD => $1,000 buys 5.0 shares
        currency: "USD",
        price5YearsAgo: 100,
        cagr5Year: calculateCAGR(100, 200, 5),
        fetchedAt: Date.now(),
      },
    });

    expect(res.currency).toBe("INR");
    expect(res.currentSharePrice).toBeCloseTo(17200, 2); // ₹17,200/share
    expect(res.fractionalShares).toBeCloseTo(5.0, 4);
    expect(res.historicalAnchor5Y).toBeCloseTo(172000, 0);
  });

  it("applies 7% conservative floor when 5-year historical CAGR is negative", () => {
    const res = calculateOpportunityCost({
      price: 100,
      matchedVia: "brand",
      stock: {
        ticker: "NKE",
        companyName: "NIKE, Inc.",
        currentPrice: 80,
        currency: "USD",
        price5YearsAgo: 120,
        cagr5Year: calculateCAGR(120, 80, 5),
        fetchedAt: Date.now(),
      },
    });

    expect(res.historicalAnchor5Y).toBeCloseTo(66.67, 1);
    expect(res.projectionRate).toBe(0.07);
    expect(res.projectionRateAdjusted).toBe(true);
    expect(res.future10Y).toBeCloseTo(196.715, 1);
  });

  it("caps extreme hypergrowth CAGR at 28% for realistic 10-year projections", () => {
    const res = calculateOpportunityCost({
      price: 100,
      matchedVia: "brand",
      stock: {
        ticker: "NVDA",
        companyName: "NVIDIA Corporation",
        currentPrice: 140,
        currency: "USD",
        price5YearsAgo: 10,
        cagr5Year: calculateCAGR(10, 140, 5), // ~69.5%
        fetchedAt: Date.now(),
      },
    });

    expect(res.projectionRate).toBe(0.28);
    expect(res.projectionRateAdjusted).toBe(true);
    expect(res.future10Y).toBeCloseTo(calculateFutureValue(100, 0.28, 10), 2);
  });

  it("summarizes Piggy Bank items per currency without mixing currencies", () => {
    const summaries = summarizePiggyBankByCurrency([
      {
        id: "1",
        title: "Sony Headphones",
        price: 300,
        currency: "usd",
        ticker: "SONY",
        companyName: "Sony Group",
        fractionalShares: 3,
        projected10Y: 900,
        url: "https://amazon.com/dp/1",
        savedAt: 200,
      },
      {
        id: "2",
        title: "Nike Shoes",
        price: 10000,
        currency: "INR",
        ticker: "NKE",
        companyName: "NIKE",
        fractionalShares: 1.2,
        projected10Y: 20000,
        url: "https://nike.com/in/1",
        savedAt: 150,
      },
      {
        id: "3",
        title: "Mouse",
        price: 100,
        currency: "USD",
        ticker: "LOGI",
        companyName: "Logitech",
        fractionalShares: 1,
        projected10Y: 300,
        url: "https://amazon.com/dp/2",
        savedAt: 100,
      },
    ]);

    expect(summaries).toEqual([
      {
        currency: "USD",
        totalSaved: 400,
        totalProjected10Y: 1200,
        itemCount: 2,
        multiplier: 3,
      },
      {
        currency: "INR",
        totalSaved: 10000,
        totalProjected10Y: 20000,
        itemCount: 1,
        multiplier: 2,
      },
    ]);
  });

  it("handles non-finite numbers and invalid currency codes safely", () => {
    expect(formatCurrency(Number.NaN, "USD")).toBe("$0.00");
    expect(formatCurrency(125.5, "INVALID")).toBe("INVALID 125.50");
    expect(formatShares(Number.NaN)).toBe("0.0000");
    expect(formatShares(-2)).toBe("0.0000");
  });
});
