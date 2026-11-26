# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Everyday online shoppers and casual investors browsing e-commerce product pages who want a moment of pause to evaluate and curb impulse purchases.

## Product Purpose

Show people the real-time investment opportunity cost of everyday online purchases at the moment they consider buying, and gamify resisting impulse spending by letting them log skipped purchases into a personal Piggy Bank portfolio tracker.

## Positioning

Combines dual-lens opportunity cost — fractional shares purchasable today, a 5-year historical "what if" anchor, and 5-year/10-year compounding projections — with a gamified "Skip Purchase & Save" loop, delivered directly inline on shopping sites with zero accounts or servers.

## Operating Context

- **In-Page Opportunity Cost Surface**: A Shadow DOM-isolated price badge and expandable detail card injected next to product prices on shopping sites (dedicated parsers for Amazon, Apple, and Nike, plus Schema.org/JSON-LD and OpenGraph fallback for general e-commerce, with a floating fallback when inline placement is unavailable).
- **Toolbar Popup ("Piggy Bank" Dashboard)**: Browser action popup (`popup.html`) displaying cumulative impulse savings, 10-year projected portfolio value, skipped items history with remove/clear actions, an active/paused toggle, and a default index fallback selector (`VOO`, `QQQ`, `VTI`).
- **Background Data Engine**: Manifest V3 service worker / background script querying public Yahoo Finance endpoints with a 6-hour local cache, offline baseline estimates, and FX currency conversion (e.g., USD/INR).

## Capabilities and Constraints

- **100% Local & Zero-Server Privacy**: Saved purchases (capped at 200 items), user settings, and 6-hour stock quote caches are stored exclusively in `browser.storage.local`. No user accounts, backend servers, or analytics telemetry.
- **Cross-Browser Manifest V3 Extension**: Targets Chromium-based browsers (`dist/`) and Firefox (`dist-firefox/`) via `webextension-polyfill`, built with Vite, React, TypeScript, and Tailwind CSS.
- **Host Page Isolation**: Content UI renders inside a Shadow DOM root so host store styles never break the extension or leak onto merchant pages.
- **3-Tier Ticker Matching**: Resolves product brand stock first, retailer stock second, and the user's configured index ETF benchmark (`VOO` default, `QQQ`, or `VTI`) third.
- **Grounded Compounding Estimates**: Uses 5-year historical CAGR normalized to a 7%–28% annual rate band for 5-year and 10-year projections, with explicit cached-baseline fallback labeling when live quotes are unavailable.
- **Open Decision — Product Naming**: Public naming between `"Invest Instead"` and `"WWD"` is explicitly open and undecided.

## Brand Commitments

- Working codebase uses `"Invest Instead"` (`wwd-invest-instead`, `Invest Instead` short name, `wwd_*` storage keys), pending final public naming between `"Invest Instead"` and `"WWD"`.
- Privacy-first, zero-server local architecture is a binding product commitment.

## Evidence on Hand

- Working extension implementation across `src/content/components/OpportunityBadge.tsx`, `src/popup/App.tsx`, `src/shared/finance.ts`, `src/shared/tickers.ts`, `src/shared/storage.ts`, and `src/background/yahooFinance.ts`.
- Programmatic extension icon generation (`16`, `48`, `128` PNG) in `scripts/build.mjs`.
- **Absences (do not fabricate)**: No user testimonials, case studies, press quotes, live brokerage integrations, or guaranteed financial return claims exist.

## Product Principles

1. **Point-of-Purchase Clarity**: Surface the opportunity cost right beside the price so reflection happens naturally before checkout without obstructing the page.
2. **Gamify the Skip, Not the Spend**: Reward passing on an impulse buy by turning skipped purchases into visible long-term Piggy Bank momentum.
3. **Grounded Numbers Over Hype**: Pair real tickers and 5-year historical context with bounded compounding rates instead of exaggerated promises.
4. **Zero-Knowledge Local Privacy**: Keep browsing context, skipped items, and preferences strictly on the user's device with no server dependency.
5. **Host-Safe Resilience**: Isolate extension UI in Shadow DOM and degrade gracefully across arbitrary storefronts and offline quote states.
