import { describe, expect, it } from "vitest";
import { parseYahooChartResponse } from "../src/background/yahooFinance";

describe("parseYahooChartResponse", () => {
  it("parses current price, 5-year start price, and computes 5Y CAGR", () => {
    const nowSec = Math.floor(Date.now() / 1000);
    const fiveYearsAgoSec = nowSec - Math.round(5 * 365.25 * 24 * 3600);

    const parsed = parseYahooChartResponse(
      {
        chart: {
          result: [
            {
              meta: {
                symbol: "AMZN",
                shortName: "Amazon.com, Inc.",
                currency: "USD",
                regularMarketPrice: 200,
              },
              timestamp: [fiveYearsAgoSec, nowSec],
              indicators: {
                adjclose: [{ adjclose: [100, 200] }],
              },
            },
          ],
        },
      },
      "AMZN",
      "Amazon",
    );

    expect(parsed).not.toBeNull();
    expect(parsed?.ticker).toBe("AMZN");
    expect(parsed?.currentPrice).toBe(200);
    expect(parsed?.price5YearsAgo).toBe(100);
    expect(parsed?.cagr5Year).toBeCloseTo(0.1487, 3);
    expect(parsed?.isFallbackEstimate).toBe(false);
  });
});
