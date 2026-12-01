import React from "react";
import { act } from "react";
import { createRoot, Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpportunityBadge } from "../src/content/components/OpportunityBadge";
import { App } from "../src/popup/App";
import { getBrowserApi } from "../src/shared/browser";

// Enable React act() environment in Vitest/jsdom
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

async function flushEffects() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("UI hardening", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
  });

  it("shows error banner and retry button in App when GET_PIGGY_BANK fails instead of empty state", async () => {
    const sendMessage = vi.mocked(getBrowserApi().runtime.sendMessage);
    sendMessage.mockRejectedValueOnce(new Error("Storage offline"));

    await act(async () => {
      root.render(React.createElement(App));
    });
    await flushEffects();

    expect(container.textContent).toContain("Storage offline");
    expect(container.textContent).toContain("Try again");
    expect(container.textContent).not.toContain("No skipped purchases yet");
  });

  it("rolls back optimistic Active/Paused toggle and displays error on UPDATE_SETTINGS failure", async () => {
    const sendMessage = vi.mocked(getBrowserApi().runtime.sendMessage);
    sendMessage
      .mockResolvedValueOnce({ ok: true, data: [] })
      .mockResolvedValueOnce({
        ok: true,
        data: { enabled: true, defaultFallbackTicker: "VOO" },
      })
      .mockResolvedValueOnce({ ok: false, error: "Write denied" });

    await act(async () => {
      root.render(React.createElement(App));
    });
    await flushEffects();

    const toggleBtn = Array.from(container.querySelectorAll("button")).find(
      (btn) => btn.textContent?.includes("Active"),
    );
    expect(toggleBtn).toBeTruthy();

    await act(async () => {
      toggleBtn?.click();
    });
    await flushEffects();

    expect(toggleBtn?.textContent).toContain("Active");
    expect(container.textContent).toContain("Write denied");
  });

  it("separates mixed-currency totals in App instead of adding USD and INR raw", async () => {
    const sendMessage = vi.mocked(getBrowserApi().runtime.sendMessage);
    sendMessage
      .mockResolvedValueOnce({
        ok: true,
        data: [
          {
            id: "1",
            title: "Headphones 🚀 超長タイトル",
            price: 100,
            currency: "USD",
            ticker: "SONY",
            companyName: "Sony",
            fractionalShares: 1,
            projected10Y: 250,
            url: "https://amazon.com/dp/1",
            savedAt: 200,
          },
          {
            id: "2",
            title: "Shoes",
            price: 5000,
            currency: "INR",
            ticker: "NKE",
            companyName: "NIKE",
            fractionalShares: 0.5,
            projected10Y: 12000,
            url: "javascript:alert(1)",
            savedAt: 100,
          },
        ],
      })
      .mockResolvedValueOnce({
        ok: true,
        data: { enabled: true, defaultFallbackTicker: "VOO" },
      });

    await act(async () => {
      root.render(React.createElement(App));
    });
    await flushEffects();

    expect(container.textContent).toContain("Skipped Spend (USD)");
    expect(container.textContent).toContain("$100");
    expect(container.textContent).toContain("₹5,000");
    expect(container.textContent).not.toContain("$5,100");
    // Unsafe javascript: URL is not rendered as a link
    expect(container.querySelector('a[href^="javascript:"]')).toBeNull();
  });

  it("surfaces inline error when OpportunityBadge save fails and respects alreadySaved", async () => {
    const onSave = vi.fn().mockRejectedValueOnce(new Error("Quota exceeded"));
    const product = {
      title: "Extremely Long Product Name ".repeat(6) + "🔥",
      price: 299,
      currency: "USD",
      brand: "Apple",
      retailerDomain: "apple.com",
      url: "https://www.apple.com/shop/test",
    };
    const calc = {
      price: 299,
      currency: "USD",
      ticker: "AAPL",
      companyName: "Apple Inc.",
      matchedVia: "brand" as const,
      currentSharePrice: 200,
      fractionalShares: 1.495,
      historicalAnchor5Y: 600,
      historicalGainPct: 100.6,
      cagr5Year: 0.15,
      projectionRate: 0.15,
      projectionRateAdjusted: false,
      future5Y: 601,
      future10Y: 1209,
      isFallbackEstimate: false,
      alreadySaved: false,
    };

    await act(async () => {
      root.render(
        React.createElement(OpportunityBadge, {
          product,
          calculation: calc,
          onSaveToPiggyBank: onSave,
        }),
      );
    });

    const pillBtn = container.querySelector("button");
    await act(async () => {
      pillBtn?.click();
    });

    const saveBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Skip Purchase & Save"),
    );
    expect(saveBtn).toBeTruthy();

    await act(async () => {
      saveBtn?.click();
    });
    await flushEffects();

    expect(container.textContent).toContain("Quota exceeded");
    expect(saveBtn?.disabled).toBe(false);

    // Rerender with alreadySaved = true
    await act(async () => {
      root.render(
        React.createElement(OpportunityBadge, {
          product,
          calculation: { ...calc, alreadySaved: true },
          onSaveToPiggyBank: onSave,
        }),
      );
    });

    expect(container.textContent).toContain("Saved $299.00 to Piggy Bank");
  });

  it("renders dynamic ETF benchmark label for QQQ instead of hardcoded S&P 500", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const product = {
      title: "Indie Desk Mat",
      price: 50,
      currency: "USD",
      brand: null,
      retailerDomain: "indie.example",
      url: "https://indie.example/mat",
    };
    const calc = {
      price: 50,
      currency: "USD",
      ticker: "QQQ",
      companyName: "Invesco QQQ Trust",
      matchedVia: "index" as const,
      currentSharePrice: 500,
      fractionalShares: 0.1,
      historicalAnchor5Y: 110,
      historicalGainPct: 120,
      cagr5Year: 0.17,
      projectionRate: 0.17,
      projectionRateAdjusted: true,
      future5Y: 110,
      future10Y: 240,
      isFallbackEstimate: false,
    };

    await act(async () => {
      root.render(
        React.createElement(OpportunityBadge, {
          product,
          calculation: calc,
          onSaveToPiggyBank: onSave,
        }),
      );
    });

    await act(async () => {
      container.querySelector("button")?.click();
    });

    expect(container.textContent).toContain("Nasdaq 100 ETF");
    expect(container.textContent).not.toContain("S&P 500 Benchmark");
    expect(container.textContent).not.toContain("(normalized)");
  });

  it("renders consistent two-part Swiss fare tag across host storefronts", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const product = {
      title: "Sneakers",
      price: 120,
      currency: "USD",
      brand: "Nike",
      retailerDomain: "nike.com",
      url: "https://www.nike.com/t/sneakers",
    };
    const calc = {
      price: 120,
      currency: "USD",
      ticker: "NKE",
      companyName: "NIKE, Inc.",
      matchedVia: "brand" as const,
      currentSharePrice: 80,
      fractionalShares: 1.5,
      historicalAnchor5Y: 90,
      historicalGainPct: -25,
      cagr5Year: -0.05,
      projectionRate: 0.07,
      projectionRateAdjusted: true,
      future5Y: 168,
      future10Y: 236,
      isFallbackEstimate: false,
    };

    await act(async () => {
      root.render(
        React.createElement(OpportunityBadge, {
          product,
          calculation: calc,
          onSaveToPiggyBank: onSave,
        }),
      );
    });
    const pill = container.querySelector("button")!;
    expect(pill.className).toContain("bg-[#f4f5f0]");
    expect(pill.className).toContain("border-[#131815]");
    expect(pill.className).toContain("text-[#131815]");
  });

  it("avoids stacking-context trap and clamps open OpportunityBadge card inside viewport", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const product = {
      title: "Test Watch",
      price: 250,
      currency: "USD",
      brand: "Apple",
      retailerDomain: "apple.com",
      url: "https://www.apple.com/shop/watch",
    };
    const calc = {
      price: 250,
      currency: "USD",
      ticker: "AAPL",
      companyName: "Apple Inc.",
      matchedVia: "brand" as const,
      currentSharePrice: 200,
      fractionalShares: 1.25,
      historicalAnchor5Y: 500,
      historicalGainPct: 100,
      cagr5Year: 0.15,
      projectionRate: 0.15,
      projectionRateAdjusted: false,
      future5Y: 502,
      future10Y: 1011,
      isFallbackEstimate: false,
    };

    await act(async () => {
      root.render(
        React.createElement(OpportunityBadge, {
          product,
          calculation: calc,
          onSaveToPiggyBank: onSave,
        }),
      );
    });

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.className).not.toContain("z-[2147483640]");

    const pillBtn = container.querySelector("button")!;
    // Simulate trigger scrolled above the viewport (negative bottom)
    vi.spyOn(pillBtn, "getBoundingClientRect").mockReturnValue({
      top: -120,
      bottom: -90,
      left: 40,
      right: 180,
      width: 140,
      height: 30,
      x: 40,
      y: -120,
      toJSON: () => ({}),
    });

    await act(async () => {
      pillBtn.click();
    });
    await flushEffects();

    const card = wrapper.querySelector("div.fixed, div[style*='position: fixed']") as HTMLElement;
    expect(card).toBeTruthy();
    expect(card.className).toContain("max-h-[calc(100vh-24px)]");
    expect(card.className).toContain("overflow-y-auto");
    expect(card.style.top).toBe("12px");
  });

  it("exposes dialog/disclosure ARIA, manages focus, and shows cumulative Piggy Bank payoff on save", async () => {
    const onSave = vi.fn().mockResolvedValueOnce([
      {
        id: "1",
        title: "Watch",
        price: 250,
        currency: "USD",
        ticker: "AAPL",
        companyName: "Apple Inc.",
        fractionalShares: 1.25,
        projected10Y: 1011,
        url: "https://www.apple.com/shop/watch",
        savedAt: Date.now(),
      },
      {
        id: "2",
        title: "Case",
        price: 50,
        currency: "USD",
        ticker: "AAPL",
        companyName: "Apple Inc.",
        fractionalShares: 0.25,
        projected10Y: 200,
        url: "https://www.apple.com/shop/case",
        savedAt: Date.now() - 86400000,
      },
    ]);
    const product = {
      title: "Watch",
      price: 250,
      currency: "USD",
      brand: "Apple",
      retailerDomain: "apple.com",
      url: "https://www.apple.com/shop/watch",
    };
    const calc = {
      price: 250,
      currency: "USD",
      ticker: "AAPL",
      companyName: "Apple Inc.",
      matchedVia: "brand" as const,
      currentSharePrice: 200,
      fractionalShares: 1.25,
      historicalAnchor5Y: 500,
      historicalGainPct: 100,
      cagr5Year: 0.15,
      projectionRate: 0.15,
      projectionRateAdjusted: false,
      future5Y: 502,
      future10Y: 1011,
      isFallbackEstimate: false,
    };

    await act(async () => {
      root.render(
        React.createElement(OpportunityBadge, {
          product,
          calculation: calc,
          onSaveToPiggyBank: onSave,
        }),
      );
    });

    const pillBtn = container.querySelector("button")!;
    expect(pillBtn.getAttribute("aria-expanded")).toBe("false");
    expect(pillBtn.getAttribute("aria-haspopup")).toBe("dialog");

    await act(async () => {
      pillBtn.click();
    });

    expect(pillBtn.getAttribute("aria-expanded")).toBe("true");
    const dialog = container.querySelector('[role="dialog"]');
    expect(dialog).toBeTruthy();
    expect(dialog?.getAttribute("aria-labelledby")).toBeTruthy();

    const closeBtn = container.querySelector(
      'button[aria-label="Close opportunity cost card"]',
    );
    expect(document.activeElement).toBe(closeBtn);

    const saveBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Skip Purchase & Save"),
    )!;
    await act(async () => {
      saveBtn.click();
    });
    await flushEffects();

    expect(container.textContent).toContain("Piggy Bank: $300.00 saved");
    expect(container.textContent).toContain("$1,211 in 10y");

    await act(async () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    expect(document.activeElement).toBe(pillBtn);
  });

  it("portals open OpportunityBadge dialog into portalContainer to escape clipped/transformed ancestors", async () => {
    const portalTarget = document.createElement("div");
    document.body.appendChild(portalTarget);
    container.style.overflow = "hidden";
    container.style.transform = "translateY(-10px)";

    const product = {
      title: "Footox Shoes",
      price: 702,
      currency: "INR",
      brand: null,
      retailerDomain: "flipkart.com",
      url: "https://www.flipkart.com/footox-shoes/p/itm1",
    };
    const calc = {
      price: 702,
      currency: "INR",
      ticker: "WMT",
      companyName: "Walmart Inc.",
      matchedVia: "retailer" as const,
      currentSharePrice: 8000,
      fractionalShares: 0.0877,
      historicalAnchor5Y: 1200,
      historicalGainPct: 71,
      cagr5Year: 0.11,
      projectionRate: 0.11,
      projectionRateAdjusted: false,
      future5Y: 1183,
      future10Y: 1993,
      isFallbackEstimate: false,
    };

    try {
      await act(async () => {
        root.render(
          React.createElement(OpportunityBadge, {
            product,
            calculation: calc,
            portalContainer: portalTarget,
            onSaveToPiggyBank: vi.fn().mockResolvedValue([]),
          }),
        );
      });

      const pillBtn = container.querySelector("button")!;
      await act(async () => {
        pillBtn.click();
      });
      await flushEffects();

      // Dialog must render inside portalTarget, NOT inside clipped `container`
      expect(container.querySelector('[role="dialog"]')).toBeNull();
      const portaledDialog = portalTarget.querySelector('[role="dialog"]') as HTMLElement;
      expect(portaledDialog).toBeTruthy();
      expect(portaledDialog.textContent).toContain("Skip Purchase & Save ₹702");
    } finally {
      portalTarget.remove();
    }
  });

  it("supports accessible labels and undo after single-item removal in App", async () => {
    const item = {
      id: "item-1",
      title: "Keyboard",
      price: 150,
      currency: "USD",
      ticker: "LOGI",
      companyName: "Logitech",
      fractionalShares: 1.5,
      projected10Y: 400,
      url: "https://example.com/kb",
      savedAt: Date.now(),
    };
    const sendMessage = vi.mocked(getBrowserApi().runtime.sendMessage);
    sendMessage
      .mockResolvedValueOnce({ ok: true, data: [item] })
      .mockResolvedValueOnce({
        ok: true,
        data: { enabled: true, defaultFallbackTicker: "VOO" },
      })
      .mockResolvedValueOnce({ ok: true, data: [] })
      .mockResolvedValueOnce({ ok: true, data: [item] });

    await act(async () => {
      root.render(React.createElement(App));
    });
    await flushEffects();

    const select = container.querySelector("select")!;
    const label = container.querySelector(`label[for="${select.id}"]`);
    expect(label?.textContent).toContain("Benchmark ETF");

    const toggleBtn = container.querySelector('button[aria-pressed="true"]');
    expect(toggleBtn).toBeTruthy();

    const removeBtn = container.querySelector(
      'button[aria-label="Remove Keyboard from Piggy Bank"]',
    ) as HTMLButtonElement;
    expect(removeBtn).toBeTruthy();

    await act(async () => {
      removeBtn.click();
    });
    await flushEffects();

    expect(container.textContent).toContain("Removed Keyboard");
    const undoBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === "Undo",
    )!;
    await act(async () => {
      undoBtn.click();
    });
    await flushEffects();

    expect(container.textContent).toContain("Keyboard");
    expect(container.textContent).not.toContain("Removed Keyboard");
  });
});
