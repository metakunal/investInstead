import { getBrowserApi } from "../shared/browser";
import { calculateOpportunityCost } from "../shared/finance";
import {
  addSavedPurchase,
  clearPiggyBank,
  getPiggyBank,
  getSettings,
  removeSavedPurchase,
  updateSettings,
} from "../shared/storage";
import { resolveTicker } from "../shared/tickers";
import { ExtensionMessage, ExtensionResponse } from "../shared/types";
import { getExchangeRate, getStockQuoteData } from "./yahooFinance";

const browser = getBrowserApi();

async function handleMessage(
  message: ExtensionMessage,
): Promise<ExtensionResponse> {
  try {
    switch (message.type) {
      case "GET_OPPORTUNITY_COST": {
        const settings = await getSettings();
        if (!settings.enabled) {
          return { ok: true, data: null };
        }

        const product = message.payload;
        const match = resolveTicker({
          brand: product.brand,
          title: product.title,
          retailerDomain: product.retailerDomain,
          fallbackTicker: settings.defaultFallbackTicker,
        });

        const stock = await getStockQuoteData(match.ticker, match.companyName);
        const fxRate = await getExchangeRate(stock.currency, product.currency);

        const calculation = calculateOpportunityCost({
          price: product.price,
          productCurrency: product.currency,
          fxRateToProductCurrency: fxRate,
          stock,
          matchedVia: match.matchedVia,
        });

        return { ok: true, data: calculation };
      }

      case "SAVE_TO_PIGGY_BANK": {
        const updated = await addSavedPurchase(message.payload);
        return { ok: true, data: updated };
      }

      case "GET_PIGGY_BANK": {
        const items = await getPiggyBank();
        return { ok: true, data: items };
      }

      case "REMOVE_SAVED_ITEM": {
        const updated = await removeSavedPurchase(message.payload.id);
        return { ok: true, data: updated };
      }

      case "CLEAR_PIGGY_BANK": {
        const updated = await clearPiggyBank();
        return { ok: true, data: updated };
      }

      case "GET_SETTINGS": {
        const settings = await getSettings();
        return { ok: true, data: settings };
      }

      case "UPDATE_SETTINGS": {
        const updated = await updateSettings(message.payload);
        return { ok: true, data: updated };
      }

      default:
        return { ok: false, error: "Unknown message type" };
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unexpected extension error",
    };
  }
}

browser.runtime.onMessage.addListener((rawMessage: unknown) => {
  const message = rawMessage as ExtensionMessage;
  return handleMessage(message);
});
