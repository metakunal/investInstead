---
name: "Invest Instead"
description: "Swiss Fare Timetable design system for the Invest Instead browser extension and Piggy Bank ledger."
colors:
  fare-pine: "#0d5c3d"
  fare-pine-deep: "#09442d"
  fare-tint: "#e8efe9"
  signal-mint: "#86efac"
  fare-cobalt: "#1d4ed8"
  fare-crimson: "#991b1b"
  alert-tint: "#fef2f2"
  fare-canvas: "#f4f5f0"
  fare-rail: "#eaede6"
  fare-ink: "#131815"
  fare-muted: "#444d46"
  fare-rule: "#c8cfc4"
  rail-stone: "#9aa396"
  rail-hover: "#dfe4da"
typography:
  display:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.333
    letterSpacing: "-0.025em"
    fontFeature: "\"tnum\" 1"
  headline:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0em"
    fontFeature: "\"tnum\" 1"
  title:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.43
    letterSpacing: "-0.025em"
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0em"
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1.333
    letterSpacing: "0.05em"
rounded:
  micro: "2px"
  control: "3px"
  plaque: "4px"
  pill: "9999px"
spacing:
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "16px"
components:
  button-primary:
    backgroundColor: "{colors.fare-pine}"
    textColor: "#ffffff"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  button-primary-hover:
    backgroundColor: "{colors.fare-pine-deep}"
  button-saved:
    backgroundColor: "{colors.fare-tint}"
    textColor: "{colors.fare-pine}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "10px 12px"
  button-secondary:
    backgroundColor: "{colors.fare-canvas}"
    textColor: "{colors.fare-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "6px 12px"
  button-status-active:
    backgroundColor: "{colors.fare-pine}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    rounded: "{rounded.micro}"
    padding: "6px 10px"
  pill-fare:
    backgroundColor: "{colors.fare-canvas}"
    textColor: "{colors.fare-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
  card-schedule:
    backgroundColor: "{colors.fare-canvas}"
    textColor: "{colors.fare-ink}"
    rounded: "{rounded.plaque}"
    width: "360px"
  plate-ticker:
    backgroundColor: "{colors.fare-ink}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    rounded: "{rounded.micro}"
    padding: "2px 0"
    width: "50px"
  plate-benchmark:
    backgroundColor: "{colors.fare-cobalt}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    rounded: "{rounded.micro}"
    padding: "2px 8px"
  select-benchmark:
    backgroundColor: "{colors.fare-canvas}"
    textColor: "{colors.fare-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "6px 10px"
  row-ledger:
    backgroundColor: "{colors.fare-canvas}"
    textColor: "{colors.fare-ink}"
    typography: "{typography.body}"
    padding: "10px 0"
---

# Design System: Invest Instead

## Overview

**Creative North Star: "The Civic Fare Timetable"**

Invest Instead turns everyday online retail prices into an immediate, quiet moment of financial comparison modeled after Swiss civic transit fare boards and enameled schedule plaques. Whether injected beside a price tag on a storefront or opened inside the 380px Piggy Bank toolbar popup, the interface presents fractional shares, 5-year historical context, and 10-year compounding projections as crisp, ruled timetable entries rather than dark-mode fintech cards or gamified crypto widgets.

Every surface relies on high-contrast matte bone enamel, cool secondary fare rails, and 1px hairline graphite dividers to pack dense numerical information into compact spaces without visual noise. Hierarchy comes from tabular numeric alignment, reversed carbon ink station plates, and disciplined color reservation: Signal Pine marks compounding growth and saving actions, while Timetable Cobalt identifies benchmark ETFs and keyboard focus rings.

The design system intentionally avoids external font requests, gradient fills, ambient glow halos, and soft multi-layer card stacks so that both the popup and the Shadow DOM content script load instantaneously, resist merchant CSS overrides, and keep browsing strictly local with zero third-party requests.

**Key Characteristics:**
- Matte bone enamel canvas (`#f4f5f0`) stepped against fare rail (`#eaede6`) and pine-tinted (`#e8efe9`) comparison cells.
- Crisp 2px–4px square-shouldered plaque geometry bounded by 1px hairline rules (`#c8cfc4`) or 1px–1.5px carbon ink borders (`#131815`).
- Strict `tabular-nums` alignment across every currency, share count, rate, and date readout.
- Zero external asset or webfont dependencies; icons use inline Lucide SVGs, a 24x24 stepped-column SVG mark, and build-time RGBA PNGs.

## Colors

A daylight-first enamel palette anchored by carbon ink on bone ground, reserving saturated Signal Pine for compounding growth and Timetable Cobalt for market benchmarks. Tokens live in `tailwind.config.js` (`fare.*`), `src/styles/popup.css` (`:root`), and `src/styles/content.css` (`:host`).

### Primary
- **Signal Pine** (`#0d5c3d`, `--fare-pine` / `fare.pine`): Used for +10-year compounded value figures, multiplier callouts, the primary "Skip Purchase & Save" button, the "Active" status toggle, the loading indicator pulse dot, and the icon footer band.
- **Deep Signal Pine** (`#09442d`): Hover background state for Signal Pine action buttons (`Skip Purchase & Save` and `Active` toggle).
- **Pine Tint** (`#e8efe9`, `--fare-tint-pine` / `fare.tint`): Tonal highlight fill for the "+10 Years" / "10-Year Value" rightmost column and for saved confirmation plaques.
- **Signal Mint** (`#86efac`): High-visibility phosphor accent used exclusively on dark `#131815` surfaces—specifically the active indicator dot, the tallest +10y bar in the header emblem and extension PNG icon, and the header toggle's `focus-visible` ring.

### Secondary
- **Timetable Cobalt** (`#1d4ed8`, `--fare-cobalt` / `fare.cobalt`): Used for index benchmark ETF plates (`VOO`, `QQQ`, `VTI`) in the ledger and schedule card, plus the default 2px `focus-visible` ring across light-surface buttons, links, and select controls.

### Tertiary
- **Alert Crimson** (`#991b1b`, `--fare-crimson` / `fare.crimson`): Used for inline action error text, negative 5-year historical percentage deltas, error borders (at 30%–40% opacity), destructive `Clear all` / `Remove` hover text, and error/destructive focus rings. Note: `--fare-crimson` is defined in `tailwind.config.js` and `src/styles/popup.css` `:root`, while `src/styles/content.css` `:host` applies `#991b1b` via utility classes directly.
- **Alert Tint** (`#fef2f2`): Soft crimson surface fill for error alert bars, load-error boxes, and destructive button hover washes.

### Neutral
- **Bone Enamel** (`#f4f5f0`, `--fare-canvas` / `fare.canvas`): Primary page canvas, right wing of the inline two-part pill, 360px schedule card ground, secondary buttons, and `<select>` fill.
- **Fare Rail** (`#eaede6`, `--fare-rail` / `fare.rail`): Secondary horizontal band for the popup summary rail, schedule card header, pinned footer, undo status bar, multi-currency summary chips, and scrollbar tracks.
- **Carbon Ink** (`#131815`, `--fare-ink` / `fare.ink`): Primary body and headline text, popup header bar fill, brand/retailer ticker station plates, inline pill left compartment, and crisp framing borders.
- **Graphite Muted** (`#444d46`, `--fare-ink-muted` / `fare.muted`): Secondary metadata, uppercase column headers, share unit prices, timestamps, and resting icon color.
- **Hairline Rule** (`#c8cfc4`, `--fare-rule` / `fare.rule`): 1px structural dividers separating rows, grid columns, sticky headers, and footers, plus the subtle outer ring on inline pills.
- **Rail Stone** (`#9aa396`): Scrollbar thumb fill, paused indicator dot in the header toggle, and dashed border on the empty-state Piggy Bank box.
- **Rail Hover Wash** (`#dfe4da`): Hover background for compact rail-level icon and text actions (Undo, Dismiss, Card Close).

### Named Rules
**The Two-Signal Accent Rule.** Saturated color is strictly partitioned: Signal Pine (`#0d5c3d`) means money compounded or saved, and Timetable Cobalt (`#1d4ed8`) means market benchmark ETF or keyboard focus. Never swap their meanings or introduce decorative third accents.

**The Single-Emphasis Column Rule.** In multi-column fare comparisons (`Today | +5 Years | +10 Years` and `Skipped Spend | 10-Year Value`), only the terminal 10-year column receives the Pine Tint (`#e8efe9`) surface fill and Signal Pine (`#0d5c3d`) numerals. Earlier columns remain neutral bone or fare rail.

## Typography

**Display Font:** `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
**Body Font:** `ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
**Label/Mono Font:** Same system sans stack paired with `font-variant-numeric: tabular-nums`

**Character:** A utilitarian system sans stack that eliminates network font loading and inherits OS-native legibility across Chrome and Firefox. Rank is established by abrupt weight jumps (500 to 700/800), uppercase micro-labels with `0.05em` letter-spacing, and strict tabular numerals rather than font-family contrast.

### Hierarchy
- **Display** (`800` weight, `1.5rem` / `24px`, `1.333` line-height, `-0.025em` tracking, `tabular-nums`): Popup hero totals (`Skipped Spend` and `10-Year Value`) in the 2-column summary rail.
- **Headline** (`700`–`800` weight, `1.125rem` / `18px`, `1.25` line-height, `tabular-nums`): The 3-column timetable figures (`Today`, `+5 Years`, `+10 Years` at `800` weight) inside the expanded 360px schedule card.
- **Title** (`700` weight, `0.875rem` / `14px`, `1.43` line-height, `-0.025em` tracking): Popup brand header (`Invest Instead`) and schedule card ticker heading (`h2`).
- **Body** (`400`/`500`/`600`/`700` weight, `0.75rem` / `12px`, `1.333`–`1.625` line-height): Ledger item titles, share breakdown facts, 5-year historical anchor prose, primary/secondary button labels, and inline pill text.
- **Label** (`700` weight, `11px`, `1.333` line-height, `0.05em` tracking, `uppercase`): Micro-column headers (`TODAY`, `+5 YEARS`, `+10 YEARS`, `SKIPPED SPEND`, `10-YEAR VALUE`, `LEDGER ENTRIES`), status toggle (`ACTIVE`/`PAUSED`), match-source plaques, and ticker plates (`50px` fixed width in the ledger).

### Named Rules
**The Tabular Lock Rule.** Every monetary total, share count, annual rate, multiplier, and date readout must set `tabular-nums` so vertical columns in the summary rail, 3-column timetable, and scrolled ledger align digit-for-digit.

**The Sub-12px Micro-Label Ceiling.** Uppercase `11px` labels (`tracking-wider`, `700` weight) are reserved exclusively for short column headers, station-code ticker plates, and status badges; full sentences and prose never drop below `12px` (`text-xs`).

## Layout

Two purpose-built surfaces share one spatial grammar: horizontal bands separated by `1px` hairline rules (`#c8cfc4`), with zero nested card padding inside the popup.

- **Toolbar Popup (`popup.html` & `src/popup/App.tsx`)**: Fixed `380px` width (`max-width: 100vw`, collapsing to `100vw` at `@media (max-width: 420px)`), `min-height: 460px`, `max-height: 580px`, `overflow: hidden`. Organized as a vertical flex stack:
  1. Shrink-0 carbon header (`px-4 py-3`, `16px 12px`).
  2. Shrink-0 2-column summary rail (`grid-cols-2`, cells `px-4 py-3.5` separated by a `1px` vertical `#c8cfc4` rule), plus an optional wrapped multi-currency strip (`border-t`, `px-4 py-2`).
  3. Conditional shrink-0 error (`role="alert"`) or undo (`role="status"`) strip.
  4. Scrollable ledger feed (`min-h-0 flex-1 overflow-y-auto`) with a sticky section header (`sticky top-0 z-10`, `px-4 py-2`) and `divide-y` list rows (`px-4`, `py-2.5` per row, second detail line indented `pl-[58px]` to align cleanly past the `50px` ticker plate + `8px` gap).
  5. Shrink-0 pinned footer (`px-4 py-2.5`).
- **In-Page Overlay & Shadow DOM (`src/content/index.tsx`, `src/styles/content.css`, `postcss.config.js`)**:
  - Mounts inside `<span data-wwd-host="true">` with an `open` Shadow DOM root (`inline-flex` and `vertical-align: middle` when anchored beside a price; `block` with `fixed bottom-5 right-5` fallback when unanchored).
  - `:host` applies `all: initial;` and sets `font-size: 14px; line-height: 1.4` to block host page inheritance.
  - **Build-time `rem`-to-`px` Isolation**: A custom PostCSS plugin (`shadow-dom-rem-to-px` in `postcss.config.js`) converts every `rem` unit in `src/styles/content.css` to fixed `px` at `1rem = 16px` so merchant stylesheets using non-standard root font sizes (such as `html { font-size: 62.5% }`) cannot scale the injected UI.
  - **Expanded Schedule Card (`360px` wide)**: Clamped with `max-w-[calc(100vw-24px)]` and `max-h-[calc(100vh-24px)]`. Dynamically measures `buttonRef` and `cardRef` on open, scroll, and resize to position `fixed` with a `12px` viewport margin, flipping above or below the trigger pill according to available height.

### Named Rules
**The Host-Immune Pixel Rule.** All injected Shadow DOM styles must resolve to literal `px` units at build time beneath `:host { all: initial; }` so third-party storefront `html` font-size hacks never distort badge proportions.

**The Aligned Ledger Gutter Rule.** In the Piggy Bank ledger list, secondary row metadata (`shares · date` and `→ 10Y value`) must indent `58px` (`50px` ticker plate + `8px` gap) so item titles and details form a clean left rail.

## Elevation & Depth

Depth in the popup is purely tonal and structural—zero drop shadows. Surfaces step between `#131815` (header), `#eaede6` (rail), `#e8efe9` (10-year highlight), and `#f4f5f0` (canvas) across `1px` `#c8cfc4` rules.

Only the injected in-page overlay uses crisp, neutral carbon shadows to lift floating controls off unpredictable merchant photography and backgrounds without colored glow halos:

### Shadow Vocabulary
- **Pill Plaque Rim** (`box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05), 0 0 0 1px rgba(200, 207, 196, 0.7)`): Combined `shadow-sm` and `ring-1 ring-[#c8cfc4]/70` on the inline two-part fare pill and loading pill so the bone tag stays legible over busy product pages.
- **Schedule Card Lift** (`box-shadow: 0 14px 32px rgba(19, 24, 21, 0.16)`): Grounded carbon drop shadow on the open `360px` schedule card (`z-[2147483647]`), paired with a `1.5px solid #131815` frame.

### Named Rules
**The Flat-Popup Rule.** The toolbar popup uses zero box shadows; surface separation comes strictly from background color shifts and `1px` `#c8cfc4` rules.

**The No-Glow Overlay Rule.** Injected overlays may use neutral carbon elevation (`rgba(19, 24, 21, 0.16)`) to separate from host storefronts, never colored glow halos or soft blur cards.

## Shapes

Square-shouldered plaque geometry keeps every component within a tight `2px`–`4px` corner radius range, avoiding pill capsules on controls and cards.

- **Micro-Plaques (`2px` radius)**: Station-code ticker plates (`50px` fixed width), match-source plaques (`Brand Stock`, `Store Stock`, `S&P 500 ETF`), Active/Paused header toggle, multi-currency chips, compact row action buttons, banner actions, and scrollbar thumbs.
- **Interactive Controls (`3px` radius)**: Two-part inline fare pill (`border border-[#131815]`), loading pill, header SVG emblem frame, schedule card close button, `Skip Purchase & Save` primary CTA, saved confirmation plaque, error retry button, and `Benchmark ETF` `<select>`.
- **Outer Containers (`4px` radius)**: Expanded `360px` schedule card (`border-[1.5px] border-[#131815]`), empty-state ledger frame (`border border-dashed border-[#9aa396]`), and popup load-error box (`border border-[#991b1b]/40`).
- **Circular Exception (`9999px` / `rounded-full`)**: Used solely for the `8px` (`h-2 w-2`) live indicator dot inside the Active/Paused toggle and loading pill.

### Extension Icon Provenance
`scripts/build.mjs` programmatically synthesizes `icons/icon16.png`, `icons/icon48.png`, and `icons/icon128.png` into `dist/icons/` and `dist-firefox/icons/` via `createPngIcon(size)` with zero external binary dependencies (`node:zlib` deflate). Each raster renders a square-shouldered carbon enamel plaque (`#131815`, outer mask `radius = size * 0.45`, corner radius `size * 0.1`), a Signal Pine footer band (`#0d5c3d` for `ny > 0.78`), and three ascending fare columns representing Now (`#f4f5f0`), +5y (`#f4f5f0`), and +10y (`#86efac`). The popup header renders a matching inline `24x24` SVG emblem (`#1d2420` fill, `#2f3932` border, `3px` radius).

### Named Rules
**The 2–4px Plaque Window Rule.** Interactive controls, badges, and cards stay strictly between `2px` and `4px` border-radius; full capsule pills (`rounded-full`) are prohibited on buttons, tags, and containers.

## Components

### Buttons
- **Shape:** `3px` (`rounded-[3px]`) for primary CTAs and secondary buttons; `2px` (`rounded-[2px]`) for compact header toggles and banner/row actions.
- **Primary (`Skip Purchase & Save`)**: Solid `#0d5c3d` background, `#ffffff` bold `12px` text, `padding: 10px 12px`, full card width. Transitions to `#09442d` on hover.
- **Saved State**: Shifts to `1px solid #0d5c3d` border, `#e8efe9` background, `#0d5c3d` text with a `16px` Lucide `Check` icon (`cursor-default`).
- **Header Status Toggle**: `2px` radius, `11px` uppercase bold `tracking-wider`, `padding: 6px 10px`. Active state uses `#0d5c3d` fill with `#86efac` `8px` status dot; Paused state uses `#262e29` fill, `1px solid #5b655e` border, `#e5e9e2` text, and `#9aa396` dot.
- **Secondary (`Try again`)**: `3px` radius, `1px solid #131815` border, `#f4f5f0` ground, `#131815` bold `12px` text (`padding: 6px 12px`), `#eaede6` hover fill.
- **Hover / Focus**: `transition-colors motion-reduce:transition-none`; `focus-visible:ring-2` in `#1d4ed8` on light surfaces, `#86efac` on the dark header, and `#991b1b` on destructive/error controls.

### Chips & Plaques
- **Two-Part Inline Fare Pill (`OpportunityBadge`)**: Flush split-compartment button (`rounded-[3px]`, `border border-[#131815]`, `bg-[#f4f5f0]`, `shadow-sm ring-1 ring-[#c8cfc4]/70`). Left plate (`bg-[#131815] text-[#f4f5f0] px-2 py-1 font-bold tabular-nums`) shows fractional shares + ticker; right wing (`px-2.5 py-1 text-[#0d5c3d] font-semibold tabular-nums`) shows `+10Y → [amount]` and a `14px` `ChevronDown` that rotates `180deg` when open. Loading state displays `II` on the carbon plate and an `8px` pulsing Signal Pine dot beside `Checking quote…`.
- **Station-Code Ticker Plates**: `2px` radius, `11px` bold uppercase `tracking-wider`, `#ffffff` text. Brand and store stocks use `#131815` fill; benchmark ETFs (`VOO`, `QQQ`, `VTI` or `matchedVia === "index"`) use `#1d4ed8` fill. In the popup ledger, plates hold a fixed `50px` width (`w-[50px]`) for vertical alignment.
- **Multi-Currency Chips**: `2px` radius, `1px solid #c8cfc4`, `#eaede6` fill, `padding: 2px 8px`, `12px` tabular text showing `[CODE] [Saved] → [10Y]`.

### Cards & Schedule Containers
- **Corner Style**: `4px` (`rounded-[4px]`) for the `360px` schedule card (`role="dialog"`).
- **Background**: `#f4f5f0` body with `#eaede6` header rail and `#e8efe9` `+10 Years` column highlight.
- **Border & Shadow**: `1.5px solid #131815` outer border, `0 14px 32px rgba(19, 24, 21, 0.16)` drop shadow, and internal `1px solid #c8cfc4` horizontal and vertical dividers.
- **Motion**: Enters via `.fare-plaque-reveal` (`180ms cubic-bezier(0.16, 1, 0.3, 1)` translating `4px` up and scaling from `0.985`), disabled automatically under `prefers-reduced-motion: reduce`.
- **ARIA & Focus Flow**: Trigger carries `aria-expanded`, `aria-haspopup="dialog"`, and `aria-controls`; dialog sets `aria-modal="false"` and `aria-labelledby`. Opening moves focus to the close button; closing via button, `Escape`, or outside `composedPath()` click restores focus to the trigger pill.

### Inputs / Select
- **Benchmark ETF `<select>`**: `3px` radius, `1px solid #131815` border, `#f4f5f0` background, `12px` semibold `#131815` text, `padding: 6px 10px`, explicit `<label htmlFor>` association (`Benchmark ETF`), `#1d4ed8` 2px `focus-visible` ring, and `disabled:opacity-60`.

### Ledger Feed & Alerts
- **Ruled List Rows**: Divided by `1px` `#c8cfc4` rules (`divide-y`), `padding: 10px 0` inside `px-4`. Top baseline aligns `[50px ticker plate] [truncated title] [currency price]`; second line indents `58px` to align `[shares · date]` with `[→ 10Y value] [ExternalLink] [Trash2]`.
- **Inline Banners**: Errors use `role="alert"` (`#fef2f2` ground, `#991b1b` text, `AlertCircle` icon); undo restore bar uses `role="status"` (`#eaede6` ground, `#0d5c3d` bold `Undo` button). Save confirmation emits a polite screen-reader announcement (`aria-live="polite"`).

## Do's and Don'ts

### Do:
- **Do** apply `tabular-nums` to every price, share fraction, annual percentage, multiplier, and date readout so ledger and timetable columns align vertically.
- **Do** isolate all injected content-script styles inside `:host { all: initial; }` and convert `rem` units to `px` via `postcss.config.js` so host storefronts cannot distort typography or spacing.
- **Do** keep corners within `2px`–`4px` across plaques, buttons, inputs, and cards (reserving `rounded-full` strictly for `8px` status dots).
- **Do** pair every icon-only button and external link with `aria-hidden="true"` on the SVG and descriptive `aria-label` + `title` attributes on the interactive control.
- **Do** include `motion-reduce:transition-none` / `motion-reduce:animate-none` and `@media (prefers-reduced-motion: reduce)` fallbacks on every animated surface.
- **Do** differentiate benchmark ETFs (`VOO`, `QQQ`, `VTI`) with Timetable Cobalt (`#1d4ed8`) plates and brand/retailer stocks with Carbon Ink (`#131815`) plates.

### Don't:
- **Don't** add box shadows or blurred glass backdrops to the toolbar popup; keep the popup flat and divide sections with `1px` `#c8cfc4` hairline rules.
- **Don't** load external web fonts, CDN icons, or remote images inside the popup or content UI; keep all assets bundled and local.
- **Don't** apply colored glow halos around badges, inputs, or focus states; use crisp `1px`–`1.5px` `#131815` borders and `2px` `focus-visible` rings (`#1d4ed8`, `#86efac`, or `#991b1b`).
- **Don't** tint the `Today` or `+5 Years` comparison cells green; reserve `#e8efe9` and `#0d5c3d` prominence for the `+10 Years` / `10-Year Value` column and Save actions.
- **Don't** replace square-shouldered `2px`–`4px` plaques with capsule pills (`rounded-full`) or large rounded fintech cards (`>= 8px`).
