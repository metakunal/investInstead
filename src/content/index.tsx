import React from "react";
import { createRoot, Root } from "react-dom/client";
import { getBrowserApi } from "../shared/browser";
import { STORAGE_KEYS } from "../shared/storage";
import {
  DetectedProduct,
  ExtensionResponse,
  OpportunityCalculation,
  SavedPurchase,
} from "../shared/types";
import contentCss from "../styles/content.css?inline";
import { OpportunityBadge } from "./components/OpportunityBadge";
import { parseProductFromDocument } from "./parsers";

const HOST_ATTR = "data-wwd-host";

let activeRoot: Root | null = null;
let activeHost: HTMLElement | null = null;
let portalHost: HTMLElement | null = null;
let lastSignature = "";
let lastUrl = window.location.href;
let debounceTimer: number | null = null;
let scanInFlight = false;

function cleanupExisting() {
  if (activeRoot) {
    activeRoot.unmount();
    activeRoot = null;
  }
  if (activeHost && activeHost.parentNode) {
    activeHost.parentNode.removeChild(activeHost);
  }
  activeHost = null;
  if (portalHost && portalHost.parentNode) {
    portalHost.parentNode.removeChild(portalHost);
  }
  portalHost = null;
}

function createPortalMount(): HTMLElement {
  const host = document.createElement("div");
  host.setAttribute(HOST_ATTR, "true");
  host.style.position = "fixed";
  host.style.inset = "0";
  host.style.pointerEvents = "none";
  host.style.zIndex = "2147483647";

  const shadow = host.attachShadow({ mode: "open" });
  const styleEl = document.createElement("style");
  styleEl.textContent = contentCss;
  shadow.appendChild(styleEl);

  const mountNode = document.createElement("div");
  shadow.appendChild(mountNode);

  (document.body || document.documentElement).appendChild(host);
  portalHost = host;
  return mountNode;
}

function mountShadowElement(
  anchorElement: Element | null,
  renderNode: (portalContainer: HTMLElement) => React.ReactNode,
) {
  cleanupExisting();

  const host = document.createElement("span");
  host.setAttribute(HOST_ATTR, "true");
  host.style.display = anchorElement ? "inline-flex" : "block";
  host.style.verticalAlign = "middle";

  const shadow = host.attachShadow({ mode: "open" });

  const styleEl = document.createElement("style");
  styleEl.textContent = contentCss;
  shadow.appendChild(styleEl);

  const mountNode = document.createElement("div");
  shadow.appendChild(mountNode);

  if (anchorElement && anchorElement.parentNode) {
    anchorElement.insertAdjacentElement("afterend", host);
  } else {
    document.body.appendChild(host);
  }

  const portalContainer = createPortalMount();
  activeHost = host;
  activeRoot = createRoot(mountNode);
  activeRoot.render(
    <React.StrictMode>{renderNode(portalContainer)}</React.StrictMode>,
  );
}

async function saveToPiggyBank(
  product: DetectedProduct,
  calculation: OpportunityCalculation,
): Promise<SavedPurchase[]> {
  const browser = getBrowserApi();
  const response = (await browser.runtime.sendMessage({
    type: "SAVE_TO_PIGGY_BANK",
    payload: {
      title: product.title,
      price: calculation.price,
      currency: calculation.currency,
      ticker: calculation.ticker,
      companyName: calculation.companyName,
      fractionalShares: calculation.fractionalShares,
      projected10Y: calculation.future10Y,
      url: product.url,
    },
  })) as ExtensionResponse<SavedPurchase[]>;

  if (!response?.ok) {
    throw new Error(response?.error || "Failed to save to Piggy Bank");
  }
  return Array.isArray(response.data) ? response.data : [];
}

async function scanAndMount() {
  if (scanInFlight) return;
  scanInFlight = true;

  let loadingTimer: number | null = null;
  let showedLoading = false;

  try {
    const parsed = parseProductFromDocument(document, window.location.href);
    if (!parsed) {
      if (lastSignature !== "") {
        cleanupExisting();
        lastSignature = "";
      }
      return;
    }

    const signature = `${parsed.product.url}::${parsed.product.price}::${parsed.product.currency}::${parsed.product.brand || ""}`;
    if (signature === lastSignature && activeHost && document.contains(activeHost)) {
      return;
    }

    if (!activeHost) {
      loadingTimer = window.setTimeout(() => {
        showedLoading = true;
        mountShadowElement(
          parsed.anchorElement,
          () => (
            <span
              aria-busy="true"
              className="ms-2 inline-flex items-stretch overflow-hidden rounded-[3px] border border-[#131815] bg-[#f4f5f0] text-xs font-medium text-[#131815] shadow-sm ring-1 ring-[#c8cfc4]/70"
            >
              <span className="bg-[#131815] px-2 py-1 font-bold tracking-wide text-[#f4f5f0]">
                II
              </span>
              <span className="flex items-center gap-1.5 px-2.5 py-1">
                <span className="h-2 w-2 rounded-full bg-[#0d5c3d] animate-pulse motion-reduce:animate-none" />
                Checking quote…
              </span>
            </span>
          ),
        );
      }, 180);
    }

    const browser = getBrowserApi();
    let response: ExtensionResponse<OpportunityCalculation | null>;
    try {
      response = (await browser.runtime.sendMessage({
        type: "GET_OPPORTUNITY_COST",
        payload: parsed.product,
      })) as ExtensionResponse<OpportunityCalculation | null>;
    } catch {
      if (showedLoading) cleanupExisting();
      return;
    } finally {
      if (loadingTimer !== null) {
        window.clearTimeout(loadingTimer);
        loadingTimer = null;
      }
    }

    if (!response?.ok || !response.data) {
      cleanupExisting();
      lastSignature = "";
      return;
    }

    lastSignature = signature;
    mountShadowElement(
      parsed.anchorElement,
      (portalContainer) => (
        <OpportunityBadge
          product={parsed.product}
          calculation={response.data!}
          floating={!parsed.anchorElement}
          portalContainer={portalContainer}
          onSaveToPiggyBank={saveToPiggyBank}
        />
      ),
    );
  } finally {
    if (loadingTimer !== null) {
      window.clearTimeout(loadingTimer);
    }
    scanInFlight = false;
  }
}

function scheduleScan(delayMs = 450) {
  if (debounceTimer !== null) {
    window.clearTimeout(debounceTimer);
  }
  debounceTimer = window.setTimeout(() => {
    void scanAndMount();
  }, delayMs);
}

// Initial scan
scheduleScan(250);

// Watch for variant updates (e.g. Amazon/Apple/Nike size or color changes) and SPA navigations
const observer = new MutationObserver((mutations) => {
  const isOwnMutation = mutations.every(
    (m) =>
      m.target instanceof Element &&
      (m.target.hasAttribute(HOST_ATTR) || m.target.closest(`[${HOST_ATTR}]`)),
  );
  if (!isOwnMutation) {
    scheduleScan();
  }
});

if (document.body) {
  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

// Detect SPA pushState/replaceState URL transitions (e.g. Next.js on Nike.com)
window.setInterval(() => {
  if (window.location.href !== lastUrl) {
    lastUrl = window.location.href;
    scheduleScan(300);
  }
}, 800);

window.addEventListener("popstate", () => scheduleScan(300));

// Keep already-open tabs synced with popup settings (pause/resume, fallback ETF) and Piggy Bank removals
const browserApi = getBrowserApi();
browserApi.storage?.onChanged?.addListener((changes, areaName) => {
  if (areaName !== "local") return;

  if (STORAGE_KEYS.SETTINGS in changes) {
    const nextSettings = changes[STORAGE_KEYS.SETTINGS]?.newValue as
      | { enabled?: boolean }
      | undefined;
    if (nextSettings && nextSettings.enabled === false) {
      cleanupExisting();
      lastSignature = "";
      return;
    }
    lastSignature = "";
    scheduleScan(50);
    return;
  }

  if (STORAGE_KEYS.PIGGY_BANK in changes) {
    lastSignature = "";
    scheduleScan(50);
  }
});
