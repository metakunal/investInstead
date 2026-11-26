import browser from "webextension-polyfill";

/**
 * Exposes the cross-browser WebExtensions API (`browser.*`).
 * Safe to import in test environments where browser runtime is mocked or absent.
 */
export function getBrowserApi(): typeof browser {
  return browser;
}
