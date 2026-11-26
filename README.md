# Invest Instead — Browser Extension

A browser-agnostic Manifest V3 extension (built with **Vite + React + TypeScript + Tailwind CSS + Shadow DOM + `webextension-polyfill`**) that visualizes the **investment opportunity cost** of everyday online purchases.

## Features

- **Dual Opportunity Cost**:
  - **Fractional Shares**: Shows exactly how many shares of the company's stock the purchase price buys right now.
  - **5-Year Historical Anchor ("What If")**: Shows what that money would be worth today if invested 5 years ago.
  - **Future Compounding**: Fixed 5-year and 10-year projections based on historical CAGR (normalized to a 7%–28% grounded band).
- **Smart 3-Tier Ticker Matching**:
  1. **Brand Stock** (e.g., Sony headphones on Amazon $\rightarrow$ `SONY`)
  2. **Retailer Stock** (e.g., unbranded item on Amazon $\rightarrow$ `AMZN`)
  3. **Index Benchmark Fallback** (e.g., independent store $\rightarrow$ `VOO` / `QQQ` / `VTI`)
- **Hybrid Site Detection**:
  - Dedicated parsers for **Amazon** and **Apple**.
  - Universal **Schema.org / JSON-LD** and **OpenGraph** fallback for other e-commerce websites.
- **Shadow DOM Isolation**: Inline price badge and expandable card render inside a Shadow DOM root so host website CSS never interferes.
- **Gamified Piggy Bank Dashboard**: Click **"Skip Purchase & Save"** on any item to log the savings locally (`browser.storage.local`) and watch your cumulative 10-year projected portfolio grow inside the toolbar popup.
- **Zero Server Cost**: Background worker queries public Yahoo Finance endpoints with a 6-hour local cache and offline baseline fallback.

## Build & Load

```bash
# Install dependencies
npm install

# Run unit tests
npm test

# Build for Chrome, Brave, Edge, Arc, Opera (outputs to dist/)
npm run build

# Build for Firefox (outputs to dist-firefox/)
npm run build:firefox
```

### Load in Chromium (Chrome / Brave / Edge / Arc)
1. Open `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select the `dist/` folder.

### Load in Firefox
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...** and select `dist-firefox/manifest.json`.
