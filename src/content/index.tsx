import React from "react";
import { createRoot, Root } from "react-dom/client";
import { getBrowserApi } from "../shared/browser";
import {
  DetectedProduct,
  ExtensionResponse,
  OpportunityCalculation,
} from "../shared/types";
import contentCss from "../styles/content.css?inline";
import { OpportunityBadge } from "./components/OpportunityBadge";
import { parseProductFromDocument } from "./parsers";

const HOST_ATTR = "data-wwd-host";

let activeRoot: Root | null = null;
let activeHost: HTMLElement | null = null;
let lastSignature = "";
let debounceTimer: number | null = null;

function cleanupExisting() {
  if (activeRoot) {
    activeRoot.unmount();
    activeRoot = null;
  }
  if (activeHost && activeHost.parentNode) {
    activeHost.parentNode.removeChild(activeHost);
  }
  activeHost = null;
}

async function saveToPiggyBank(
  product: DetectedProduct,
  calculation: OpportunityCalculation,
): Promise<void> {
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
  })) as ExtensionResponse;

  if (!response?.ok) {
    throw new Error(response?.error || "Failed to save to Piggy Bank");
  }
}

async function scanAndMount() {
  const parsed = parseProductFromDocument(document, window.location.href);
  if (!parsed) {
    if (lastSignature !== "") {
      cleanupExisting();
      lastSignature = "";
    }
    return;
  }

  const signature = `${parsed.product.url}::${parsed.product.price}::${parsed.product.brand || ""}`;
  if (signature === lastSignature && activeHost && document.contains(activeHost)) {
    return;
  }

  const browser = getBrowserApi();
  let response: ExtensionResponse<OpportunityCalculation | null>;
  try {
    response = (await browser.runtime.sendMessage({
      type: "GET_OPPORTUNITY_COST",
      payload: parsed.product,
    })) as ExtensionResponse<OpportunityCalculation | null>;
  } catch {
    return;
  }

  if (!response?.ok || !response.data) {
    cleanupExisting();
    lastSignature = "";
    return;
  }

  cleanupExisting();
  lastSignature = signature;

  const host = document.createElement("span");
  host.setAttribute(HOST_ATTR, "true");
  host.style.display = parsed.anchorElement ? "inline-flex" : "block";
  host.style.verticalAlign = "middle";

  const shadow = host.attachShadow({ mode: "open" });

  const styleEl = document.createElement("style");
  styleEl.textContent = contentCss;
  shadow.appendChild(styleEl);

  const mountNode = document.createElement("div");
  shadow.appendChild(mountNode);

  if (parsed.anchorElement && parsed.anchorElement.parentNode) {
    parsed.anchorElement.insertAdjacentElement("afterend", host);
  } else {
    document.body.appendChild(host);
  }

  activeHost = host;
  activeRoot = createRoot(mountNode);
  activeRoot.render(
    <React.StrictMode>
      <OpportunityBadge
        product={parsed.product}
        calculation={response.data}
        floating={!parsed.anchorElement}
        onSaveToPiggyBank={saveToPiggyBank}
      />
    </React.StrictMode>,
  );
}

function scheduleScan() {
  if (debounceTimer !== null) {
    window.clearTimeout(debounceTimer);
  }
  debounceTimer = window.setTimeout(() => {
    void scanAndMount();
  }, 500);
}

// Initial scan
scheduleScan();

// Watch for variant updates (e.g. Amazon/Apple color or size changes) and SPA navigations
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

window.addEventListener("popstate", scheduleScan);
