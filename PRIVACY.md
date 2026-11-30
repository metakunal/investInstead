# Privacy Policy — Invest Instead

**Last updated:** November 30, 2026

**Invest Instead** is a 100% local, browser-agnostic extension built with zero backend servers. We do not collect, store, sell, or transmit your personal data.

## Data Stored Locally
All extension state stays strictly inside your browser's local storage (`browser.storage.local`):
- **Piggy Bank Ledger:** Items you explicitly save using *Skip Purchase & Save* (product title, price, currency, ticker, projected values, and page URL).
- **Preferences:** Your active/paused status and default benchmark ETF (`VOO`, `QQQ`, or `VTI`).
- **Quote Cache:** Public stock and FX rate snapshots cached locally for up to 6 hours to reduce network requests.

You can delete all locally stored entries at any time via **Clear all** inside the extension popup, or by removing the extension from your browser.

## Network Requests
When detecting a product price on a shopping site, the extension's background worker requests public market data directly from:
- `https://query1.finance.yahoo.com/*`
- `https://query2.finance.yahoo.com/*`

Only the resolved **stock ticker symbol** (for example, `AMZN`, `NKE`, `AAPL`, or `VOO`) or **currency pair** (for example, `USDINR=X`) is sent to fetch quotes and 5-year historical prices. Your product titles, purchase prices, page URLs, and browsing history are **never** transmitted to any server.

## Permissions Explained
- **`storage`**: Stores your Piggy Bank ledger, preferences, and 6-hour market quote cache locally.
- **Content script access (`http://*/*`, `https://*/*`)**: Allows the extension to inspect public Schema.org/JSON-LD and storefront price tags on product pages you visit so it can display the inline opportunity-cost badge.

## Contact
If you have questions about this privacy policy, open an issue in this repository.
