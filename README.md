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
`merch.html` shows every product in your Printful store: names, mockup photos for each color, sizes and prices. Nothing gets downloaded by hand. `tools/printful_merch.py` pulls it all and the **Merch sync** workflow runs it every morning.

**One-time setup**
1. Printful → Stores → Quick Stores: make the store your products sell from (Printful takes the payment, prints, ships and pays you your profit). Billing → Quick Stores payments → Set up payouts.
2. Paste the Quick Store link into `merchStoreUrl` in `assets/js/config.js`. That also shows the MERCH links in the menus.
3. [developers.printful.com](https://developers.printful.com/) → Tokens → create a private token for your store with **View store products**, **View all stores** and **Manage store products**.
4. This repo → Settings → Secrets and variables → Actions → New repository secret: name `PRINTFUL_TOKEN`, paste the token. Never put the token in a file.
5. Actions → **Merch sync** → Run workflow. About a minute later the page is updated.

**After that**
- Add, edit or hide (ignore) a product in Printful. The next morning's run picks it up, or run **Merch sync** yourself.
- Give one product its own Buy link in `data/merch-links.json`. Every other product's Buy goes to `merchStoreUrl`.
- More than one Printful store? Set the repo variable `PRINTFUL_STORE_ID` to the one to show.

**Prices that keep a profit**
```
python3 tools/printful_merch.py prices --report ~/merch-costs.csv
```
Suggests a price for every size and color from Printful's own catalog costs: at least 40% profit and at least $10 per item after card fees (2.9% + $0.30), rounded up to the dollar, with $1 extra cost assumed for safety. It writes `data/merch-prices.json` and nothing else. The cost and profit table goes to the file you name, outside this public repo. Change the rule with `--margin`, `--min-profit` and `--step`. To put those prices into Printful, commit `data/merch-prices.json`, then run **Merch sync** with **Set prices in Printful** ticked.
