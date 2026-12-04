![TakaFlip banner](assets/takaflip-banner.png)

# TakaFlip

> One-click conversion of Bikroy BDT property prices to USD or Georgian Lari (GEL).

TakaFlip is a lightweight Firefox extension that scans [Bikroy](https://bikroy.com) listing and detail pages for Bangladeshi Taka (BDT) prices and instantly rewrites them in the currency you choose. It understands Bikroy's lakh/crore formatting (for example `BDT 15,00,000`), keeps up with dynamically loaded listings, and restores the original prices with a single click.

## Features

- One-click **BDT → USD** or **BDT → GEL** conversion.
- Parses South Asian grouping (`15,00,000` = 1,500,000) plus `Lac` / `Lakh` / `Crore` suffixes.
- Live exchange rates from [open.er-api.com](https://open.er-api.com), cached for 6 hours, with an offline fallback.
- Works on listing cards and property detail pages.
- Handles infinite scroll and dynamically loaded ads with a `MutationObserver`.
- **Show original BDT** restores everything instantly.
- No tracking, no data collection.

## Install

### Temporary (development)

1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Click **Load Temporary Add-on…**.
3. Select `TakaFlip.xpi` (or the `manifest.json` file).

### Permanent

Unsigned XPIs are blocked in standard Firefox. Use Firefox Developer Edition or Nightly with `xpinstall.signatures.required` set to `false` in `about:config`, or submit the extension to [AMO](https://addons.mozilla.org) for signing.

## Usage

1. Open any page on [bikroy.com](https://bikroy.com).
2. Click the TakaFlip toolbar icon.
3. Choose **US Dollar (USD)** or **Georgian Lari (GEL)**.
4. To restore the original BDT prices, click **Show original BDT**.

Converted prices are prefixed with `≈` because the exchange rate is approximate.

## How it works

`content.js` walks the page's text nodes looking for `BDT` amounts, converts them using the rate supplied by the popup, and stores the original text so it can be restored. A `MutationObserver` re-applies the conversion to newly loaded content. The popup fetches and caches rates from `open.er-api.com`.

## Project layout

```
manifest.json    Firefox (MV2) extension manifest
content.js       Page scanner / price converter
popup.html       Toolbar popup markup
popup.css        Popup styles
popup.js         Popup logic and rate fetching
icons/           Extension icons
assets/takaflip-banner.png README banner
scripts/         Helper scripts (banner generation)
TakaFlip.xpi     Packaged, installable build
LICENSE          MIT license
```

## License

Released under the [MIT License](LICENSE).

Copyright (c) 2026 itsarmen.
