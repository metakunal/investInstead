import { beforeEach, describe, expect, it } from "vitest";
import {
  STORAGE_KEYS,
  addSavedPurchase,
  getPiggyBank,
  getSettings,
  isPurchaseSaved,
  normalizeProductUrl,
  updateSettings,
} from "../src/shared/storage";
import { memoryStorage } from "./setup";

describe("storage hardening", () => {
  beforeEach(() => {
    delete memoryStorage[STORAGE_KEYS.PIGGY_BANK];
    delete memoryStorage[STORAGE_KEYS.SETTINGS];
  });

  it("normalizes tracking params and hashes when detecting duplicate saves", () => {
    const clean = normalizeProductUrl(
      "https://www.amazon.com/dp/B09XS7JWHH?utm_source=ig&ref_=nav_ya#reviews",
    );
    expect(clean).toBe("https://www.amazon.com/dp/B09XS7JWHH");

    const items = [
      {
        id: "1",
        title: "Headphones",
        price: 348,
        currency: "USD",
        ticker: "SONY",
        companyName: "Sony",
        fractionalShares: 4.1,
        projected10Y: 900,
        url: "https://www.amazon.com/dp/B09XS7JWHH?tag=foo",
        savedAt: 1000,
      },
    ];

    expect(
      isPurchaseSaved(items, {
        url: "https://www.amazon.com/dp/B09XS7JWHH?utm_medium=social",
        price: 348,
        ticker: "sony",
      }),
    ).toBe(true);
  });

  it("deduplicates repeat addSavedPurchase calls and sanitizes titles/currencies", async () => {
    const first = await addSavedPurchase({
      title: "  MacBook Air  ",
      price: 1099,
      currency: "usd",
      ticker: "aapl",
      companyName: "Apple Inc.",
      fractionalShares: 5,
      projected10Y: 3500,
      url: "https://www.apple.com/shop/buy-mac/macbook-air",
    });
    expect(first).toHaveLength(1);
    expect(first[0].title).toBe("MacBook Air");
    expect(first[0].currency).toBe("USD");
    expect(first[0].ticker).toBe("AAPL");

    const duplicate = await addSavedPurchase({
      title: "MacBook Air",
      price: 1099,
      currency: "USD",
      ticker: "AAPL",
      companyName: "Apple Inc.",
      fractionalShares: 5,
      projected10Y: 3500,
      url: "https://www.apple.com/shop/buy-mac/macbook-air#specs",
    });
    expect(duplicate).toHaveLength(1);
  });

  it("filters corrupted Piggy Bank entries and invalid settings fallbacks", async () => {
    memoryStorage[STORAGE_KEYS.PIGGY_BANK] = [
      null,
      { id: "bad", price: -10 },
      {
        id: "good",
        title: "Valid Item",
        price: 50,
        currency: "USD",
        ticker: "VOO",
        companyName: "Vanguard",
        fractionalShares: 0.1,
        projected10Y: 130,
        url: "https://example.com/item",
        savedAt: 123,
      },
    ];
    const items = await getPiggyBank();
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe("good");

    const updated = await updateSettings({
      defaultFallbackTicker: "INVALID_TICKER",
    });
    expect(updated.defaultFallbackTicker).toBe("VOO");
    expect((await getSettings()).defaultFallbackTicker).toBe("VOO");
  });
});
