# Invest Instead — Browser Extension

See what everyday online purchases could become if invested in the company's stock or an index ETF instead.  
**100% local · zero servers · works on Chrome, Brave, Edge, Arc, and Firefox.**

---

## Install in 30 Seconds (No Store Account Needed)

You do **not** need Node.js or Git to install the extension—just download the ZIP from the [v1.0.0 Release](https://github.com/metakunal/investInstead/releases/tag/v1.0.0).

### Chrome / Brave / Edge / Arc / Opera
1. Download **[invest-instead-chrome.zip](https://github.com/metakunal/investInstead/releases/download/v1.0.0/invest-instead-chrome.zip)** from the [v1.0.0 Release](https://github.com/metakunal/investInstead/releases/tag/v1.0.0).
2. **Unzip** the downloaded file into a permanent folder (e.g. `Documents/invest-instead-chrome/`).  
   *(Keep this folder—do not delete it after installing.)*
3. Open your browser's extensions page:
   - **Chrome:** `chrome://extensions`
   - **Brave:** `brave://extensions`
   - **Edge:** `edge://extensions`
   - **Arc:** `arc://extensions`
4. Turn on **Developer mode** (toggle in the top-right corner).
5. Click **Load unpacked** and select the unzipped folder containing `manifest.json`.
6. Pin **Invest Instead** from the puzzle-piece icon in your toolbar, then browse Amazon, Apple, Nike, or any storefront!

### Firefox
1. Download **[invest-instead-firefox.zip](https://github.com/metakunal/investInstead/releases/download/v1.0.0/invest-instead-firefox.zip)** from the [v1.0.0 Release](https://github.com/metakunal/investInstead/releases/tag/v1.0.0) and unzip it.
2. Open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...** and select `manifest.json` inside the unzipped folder.
   *(Note: Firefox temporary add-ons unload when the browser restarts; for permanent 1-click install, sign an `.xpi` via Mozilla AMO "On your own".)*

---

## Features

- **Dual Opportunity Cost**:
  - **Fractional Shares**: Shows how many shares of the company's stock the product price buys today.
  - **5-Year Historical Anchor ("What If")**: Shows what that money would be worth today if invested 5 years ago.
  - **Future Compounding**: Fixed 5-year and 10-year projections based on historical CAGR (normalized to a `7%`–`28%` grounded band).
- **Smart 3-Tier Ticker Matching**:
  1. **Brand Stock** (e.g., Sony headphones on Amazon $\rightarrow$ `SONY`, Nike shoes $\rightarrow$ `NKE`)
  2. **Retailer Stock** (e.g., unbranded item on Amazon $\rightarrow$ `AMZN`)
  3. **Index Benchmark Fallback** (e.g., independent store $\rightarrow$ `VOO` / `QQQ` / `VTI`)
- **Multi-Currency Support**: Automatically converts regional storefront prices (e.g. `INR ₹`, `GBP £`, `EUR €`) using live Yahoo Finance FX rates.
- **Hybrid Site Detection**: Dedicated parsers for **Amazon** (`.com`, `.in`, `.co.uk`, etc.), **Apple**, and **Nike**, plus universal **Schema.org / JSON-LD** (`Product` & `ProductGroup`) and **OpenGraph** fallbacks.
- **Shadow DOM Isolation**: Inline badge and timetable plaque render inside an isolated Shadow DOM root so host site styles never interfere.
- **Gamified Piggy Bank Ledger**: Click **Skip Purchase & Save** to record avoided impulse buys in `browser.storage.local` and track cumulative 10-year projected value inside the popup.
- **Privacy First**: See [PRIVACY.md](./PRIVACY.md). All saved items stay in local browser storage; only stock ticker symbols are queried from public Yahoo Finance endpoints.

---

## Build from Source

```bash
# Install dependencies
npm install

# Run unit tests
npm test

# Build for Chrome / Brave / Edge / Arc (outputs to dist/)
npm run build

# Build for Firefox (outputs to dist-firefox/)
npm run build:firefox
```
