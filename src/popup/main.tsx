import React from "react";
import { createRoot } from "react-dom/client";
import "../styles/popup.css";

async function mount() {
  if (
    import.meta.env.DEV &&
    !(globalThis as { browser?: { runtime?: { id?: string } } }).browser?.runtime
      ?.id &&
    !(globalThis as { chrome?: { runtime?: { id?: string } } }).chrome?.runtime
      ?.id
  ) {
    // Dev-only shim so popup.html renders interactively in Vite outside an extension host.
    let items = [
      {
        id: "dev-1",
        title: "Sony WH-1000XM5 Wireless Noise Canceling Headphones",
        price: 348,
        currency: "USD",
        ticker: "SONY",
        companyName: "Sony Group Corporation",
        fractionalShares: 4.12,
        projected10Y: 902.5,
        url: "https://www.amazon.com/dp/B09XS7JWHH",
        savedAt: Date.now() - 3600000,
      },
      {
        id: "dev-2",
        title: "Nike Air Force 1 '07",
        price: 115,
        currency: "USD",
        ticker: "NKE",
        companyName: "NIKE, Inc.",
        fractionalShares: 1.4375,
        projected10Y: 226.2,
        url: "https://www.nike.com/t/air-force-1-07",
        savedAt: Date.now() - 86400000,
      },
      {
        id: "dev-3",
        title: "Minimalist Desk Lamp",
        price: 84,
        currency: "USD",
        ticker: "VOO",
        companyName: "Vanguard S&P 500 ETF",
        fractionalShares: 0.16,
        projected10Y: 218.0,
        url: "https://example.com/lamp",
        savedAt: Date.now() - 172800000,
      },
    ];
    let settings = { enabled: true, defaultFallbackTicker: "VOO" };
    const mockApi = {
      runtime: {
        id: "dev-preview",
        sendMessage: async (msg: {
          type: string;
          payload?: Record<string, unknown>;
        }) => {
          switch (msg.type) {
            case "GET_PIGGY_BANK":
              return { ok: true, data: items };
            case "GET_SETTINGS":
              return { ok: true, data: settings };
            case "UPDATE_SETTINGS":
              settings = { ...settings, ...(msg.payload || {}) };
              return { ok: true, data: settings };
            case "REMOVE_SAVED_ITEM":
              items = items.filter((i) => i.id !== msg.payload?.id);
              return { ok: true, data: items };
            case "CLEAR_PIGGY_BANK":
              items = [];
              return { ok: true, data: items };
            case "SAVE_TO_PIGGY_BANK":
              return { ok: true, data: items };
            default:
              return { ok: true, data: items };
          }
        },
      },
    };
    (globalThis as Record<string, unknown>).chrome = mockApi;
    (globalThis as Record<string, unknown>).browser = mockApi;
  }

  const isBadgePreview =
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).get("surface") === "badge";

  if (isBadgePreview) {
    const { OpportunityBadge } = await import(
      "../content/components/OpportunityBadge"
    );
    const rootEl = document.getElementById("root");
    if (rootEl) {
      document.body.style.width = "100vw";
      document.body.style.maxWidth = "100vw";
      document.body.style.minHeight = "100vh";
      document.body.style.maxHeight = "none";
      document.body.style.overflow = "auto";
      document.body.style.backgroundColor = "#ffffff";
      createRoot(rootEl).render(
        <React.StrictMode>
          <main style={{ padding: "28px 32px", maxWidth: "760px" }}>
            <h1
              style={{
                fontSize: "20px",
                fontWeight: 700,
                color: "#131815",
                marginBottom: "12px",
              }}
            >
              Sony WH-1000XM5 Wireless Headphones (Sample Storefront)
            </h1>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span
                style={{ fontSize: "24px", fontWeight: 700, color: "#131815" }}
              >
                $348.00
              </span>
              <OpportunityBadge
                defaultOpen
                product={{
                  title: "Sony WH-1000XM5 Wireless Headphones",
                  price: 348,
                  currency: "USD",
                  brand: "Sony",
                  retailerDomain: "amazon.com",
                  url: "https://www.amazon.com/dp/B09XS7JWHH",
                }}
                calculation={{
                  price: 348,
                  currency: "USD",
                  ticker: "SONY",
                  companyName: "Sony Group Corporation",
                  matchedVia: "brand",
                  currentSharePrice: 84.47,
                  fractionalShares: 4.12,
                  historicalAnchor5Y: 492,
                  historicalGainPct: 41.4,
                  cagr5Year: 0.1,
                  projectionRate: 0.1,
                  projectionRateAdjusted: false,
                  future5Y: 561,
                  future10Y: 903,
                  isFallbackEstimate: false,
                }}
                onSaveToPiggyBank={async () => []}
              />
            </div>
          </main>
        </React.StrictMode>,
      );
    }
    return;
  }

  const { App } = await import("./App");
  const rootEl = document.getElementById("root");
  if (rootEl) {
    createRoot(rootEl).render(
      <React.StrictMode>
        <App />
      </React.StrictMode>,
    );
  }
}

void mount();
