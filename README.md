# beats

Source for **beats.yeahmel.com**: the Seeing Sounds beat store by YeahMel. Plain HTML, CSS and JavaScript with no build step, served by GitHub Pages.

| Page | What it's for |
|---|---|
| `index.html` | Home: Seeing Sounds, the three "what do you need?" doors, work with me |
| `store.html` | Beat store with previews, filters and the license picker |
| `cheatcodes.html` | CHEATCODES sound kit page (where the ads point) |
| `licenses.html` | License summary |

## Change things in two files
- `assets/js/config.js`: contact email, Payhip links, Meta Pixel ID, GA4 ID, socials.
- `data/beats.js`: the beat list, license prices, preview files and buy links.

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
