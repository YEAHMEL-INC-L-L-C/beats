# beats

Source for **beats.yeahmel.com**: the Seeing Sounds beat store by YeahMel. Plain HTML, CSS and JavaScript with no build step, served by GitHub Pages.

| Page | What it's for |
|---|---|
| `index.html` | Home: Seeing Sounds, the three "what do you need?" doors, work with me |
| `store.html` | Beat store with previews, filters and the license picker |
| `cheatcodes.html` | CHEATCODES sound kit page (where the ads point) |
| `licenses.html` | License summary |
| `merch.html` | Seeing Sounds merch, pulled from Printful by itself |

## Change things in two files
- `assets/js/config.js`: contact email, Payhip links, Meta Pixel ID, GA4 ID, socials.
- `data/beats.js`: the beat list, license prices, preview files and buy links.

Merch has its own setup below. You don't edit `data/merch.js` by hand.

## Preview on your computer
From this folder (same on Ubuntu and macOS):
```
python3 -m http.server 8000
```
Then open http://localhost:8000.

## Go live
1. Repo Settings → Pages → deploy from branch `main`, folder `/ (root)`.
2. DNS for yeahmel.com: add one `CNAME` record, name `beats`, value `yeahmel-inc-l-l-c.github.io`. Change nothing else (the MX records carry your email).
3. Tick **Enforce HTTPS** in Pages settings once it's offered.

## Add a beat preview
1. Make a 30-60 s **tagged** MP3 (your producer tag on it, 128 kbps is plenty) and name it after the beat's `id`, e.g. `ereoigo-preview.mp3`.
2. Put it in `assets/audio/`.
3. In `data/beats.js`, set that beat's `preview: "assets/audio/ereoigo-preview.mp3"`.

A beat with no preview shows a "Preview soon" label and a greyed-out play button. If a listed file is missing or misnamed, the player says "preview didn't load" instead of failing silently.

Keep full-length WAVs, stems, project files and the kit zip out of this repo. It's public. Only short tagged MP3 previews go in `assets/audio/`.

## Merch (Printful)
`merch.html` shows every product in your Printful Quick Store ([yeahmel.printful.me](https://yeahmel.printful.me/)): names, mockup photos for each color, sizes and prices. Each Buy button opens that product in the Quick Store, where Printful takes the payment, prints, ships and pays you your profit (US only). Nothing gets downloaded by hand: `tools/printful_merch.py` reads the public Quick Store page and the **Merch sync** workflow runs it every morning, so no token is needed.

**Day to day**
- Add, edit, re-price or remove a product in the Quick Store. The next morning's run picks it up, or run **Merch sync** yourself (Actions → Merch sync → Run workflow).
- Leave a product off the site without touching Printful: add its id, name or slug to `hide` in `data/merch-links.json` (the duplicate "warmin up!" hoodie is hidden that way).
- Point one product's Buy button somewhere else with `products` in `data/merch-links.json`.
- Clearing `merchStoreUrl` in `assets/js/config.js` hides the MERCH links again.
- Selling from a different Printful store type instead (Shopify, Wix and so on): set `merchStoreUrl` to that store's link and add a Printful private token with **View store products** and **View all stores** as the repo secret `PRINTFUL_TOKEN` (Settings → Secrets and variables → Actions). Never put the token in a file. More than one store? Set the repo variable `PRINTFUL_STORE_ID`.

**Prices that keep a profit**
```
python3 tools/printful_merch.py prices --report ~/merch-costs.csv
```
Suggests a price for every size and color from Printful's own catalog costs: at least 40% profit and at least $10 per item after card fees (2.9% + $0.30), rounded up to the dollar, with $1 extra cost assumed for safety. It writes `data/merch-prices.json` and nothing else. The cost and profit table goes to the file you name, outside this public repo. Change the rule with `--margin`, `--min-profit` and `--step`. Quick Store prices are changed in Printful (Stores → your Quick Store → Products → Edit); the next sync shows them here. For a token-connected store, commit `data/merch-prices.json`, then run **Merch sync** with **Set prices in Printful** ticked. With Quick Store data the estimate assumes one print area, so a back or sleeve print costs a few dollars more than shown.
