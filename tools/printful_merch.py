#!/usr/bin/env python3
"""
Printful -> merch.html, without downloading anything by hand.

  sync          Pull every product (names, mockups, colors, sizes, prices) and write
                data/merch.js + assets/img/merch/. When merchStoreUrl in assets/js/config.js is a
                Printful Quick Store (*.printful.me), it reads that public store page: no token,
                and each Buy button opens that product in the Quick Store. Otherwise it reads
                your store through the Printful API and needs PRINTFUL_TOKEN.
  prices        Suggest retail prices that keep a profit, from Printful's public catalog
                costs. Reads data/merch.js, writes data/merch-prices.json (prices only) and
                prints a private cost/profit table. No token needed.
  apply-prices  Push data/merch-prices.json into Printful as your retail prices.
                Needs PRINTFUL_TOKEN with "Manage store products". Dry run unless --yes.

Same commands on Ubuntu and macOS (Python 3.9+, standard library only; Pillow is optional
and only used to shrink mockups to WebP):

  python3 tools/printful_merch.py sync                 # Quick Store, no token
  PRINTFUL_TOKEN=... python3 tools/printful_merch.py sync --source api
  python3 tools/printful_merch.py prices --report /path/outside/repo/merch-costs.csv
  PRINTFUL_TOKEN=... python3 tools/printful_merch.py apply-prices --yes

The repo is public: costs and profit never go into it. Only retail prices, which the page
shows anyway.
"""
import argparse
import csv
import hashlib
import html as htmlmod
import io
import json
import math
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from datetime import datetime, timezone

API = "https://api.printful.com"
UA = "seeing-sounds-merch-sync/1.0"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MERCH_JS = os.path.join(ROOT, "data", "merch.js")
LINKS_JSON = os.path.join(ROOT, "data", "merch-links.json")
PRICES_JSON = os.path.join(ROOT, "data", "merch-prices.json")
CONFIG_JS = os.path.join(ROOT, "assets", "js", "config.js")
IMG_DIR = os.path.join(ROOT, "assets", "img", "merch")
IMG_WEB = "assets/img/merch/"

SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "2XL", "XXL", "3XL", "XXXL", "4XL", "5XL", "6XL"]
NOT_PLACEMENTS = {"preview", "mockup"}


class Stop(Exception):
    """A problem the person has to fix. Printed plainly, exit code 1."""


# ---------------------------------------------------------------- http
def request(method, path, token=None, store_id=None, body=None, tries=5):
    url = path if path.startswith("http") else API + path
    headers = {"User-Agent": UA, "Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    if store_id:
        headers["X-PF-Store-Id"] = str(store_id)
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    for attempt in range(tries):
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            text = e.read().decode(errors="replace")
            if e.code == 429 and attempt < tries - 1:
                wait = int(e.headers.get("Retry-After") or 60)
                print(f"  Printful says slow down; waiting {wait}s", file=sys.stderr)
                time.sleep(wait + 1)
                continue
            if e.code >= 500 and attempt < tries - 1:
                time.sleep(5 * (attempt + 1))
                continue
            try:
                msg = json.loads(text).get("error", {}).get("message") or text
            except ValueError:
                msg = text
            if e.code == 401:
                raise Stop("Printful refused the token (401). Make a new private token and update the "
                           "PRINTFUL_TOKEN secret. Printful said: " + str(msg)[:200])
            if e.code == 403:
                raise Stop(f"The token is missing a permission for {path} (403). Give it "
                           "'View store products' and 'View all stores' (plus 'Manage store products' "
                           "for apply-prices). Printful said: " + str(msg)[:200])
            raise Stop(f"Printful {method} {path} failed with {e.code}: {str(msg)[:300]}")
        except urllib.error.URLError as e:
            if attempt < tries - 1:
                time.sleep(5 * (attempt + 1))
                continue
            raise Stop(f"Could not reach Printful ({e.reason}).")
    raise Stop(f"Printful {method} {path} kept failing.")


def need_token():
    tok = os.environ.get("PRINTFUL_TOKEN", "").strip()
    if not tok:
        raise Stop("PRINTFUL_TOKEN is not set. Create a private token at developers.printful.com "
                   "(Tokens) and add it as the repo secret PRINTFUL_TOKEN.")
    return tok


_catalog = {}


def catalog_product(pid):
    """Public Printful catalog entry: blank's type, placement prices, per-variant base cost and color hex."""
    if pid not in _catalog:
        _catalog[pid] = request("GET", f"/products/{pid}")["result"]
    return _catalog[pid]


# ---------------------------------------------------------------- helpers
def slugify(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()
    return s or "item"


def size_key(s):
    u = (s or "").upper().replace(" ", "")
    return (SIZE_ORDER.index(u), "") if u in SIZE_ORDER else (len(SIZE_ORDER), u)


def category_for(cat):
    """Friendly shelf name from the catalog blank, e.g. 'Gildan 18500 | Unisex Heavy Blend Hoodie'."""
    t = " ".join([cat.get("type", ""), cat.get("type_name", ""), cat.get("title", "")]).lower()
    rules = [
        ("Hoodies & crews", ["hoodie", "sweatshirt", "crewneck", "crew neck", "zip"]),
        ("Pants & shorts", ["sweatpant", "jogger", "pants", "shorts", "leggings"]),
        ("Hats", ["beanie", "hat", "cap", "visor", "bucket"]),
        ("Tees & tops", ["t-shirt", "tshirt", "tee", "tank", "long sleeve", "crop", "shirt", "jersey"]),
        ("Jackets", ["jacket", "windbreaker", "bomber"]),
        ("Bags", ["bag", "tote", "backpack", "fanny"]),
        ("Posters & art", ["poster", "canvas", "print", "frame"]),
        ("Phone cases", ["phone", "case"]),
        ("Mugs & drinkware", ["mug", "bottle", "tumbler", "glass"]),
        ("Stickers", ["sticker"]),
    ]
    for name, words in rules:
        if any(w in t for w in words):
            return name
    return "Accessories"


def read_merch_js(path=MERCH_JS):
    if not os.path.exists(path):
        return None
    txt = open(path, encoding="utf-8").read()
    m = re.search(r"window\.MERCH\s*=\s*(\{.*\})\s*;?\s*$", txt, re.S)
    if not m:
        raise Stop(f"{path} isn't in the expected 'window.MERCH = {{...}};' shape.")
    return json.loads(m.group(1))


def write_merch_js(data, path=MERCH_JS):
    head = ("/* Generated by tools/printful_merch.py from your Printful store. Don't edit by hand:\n"
            "   change products in Printful, then run the 'Merch sync' workflow (or wait for the daily run).\n"
            "   Buy links per product live in data/merch-links.json. */\n")
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(head + "window.MERCH = " + json.dumps(data, indent=2, ensure_ascii=False) + ";\n")
    os.replace(tmp, path)


def load_links():
    if not os.path.exists(LINKS_JSON):
        return {}
    return json.load(open(LINKS_JSON, encoding="utf-8"))


def placements_of(variant):
    out = []
    for f in variant.get("files") or []:
        t = (f.get("type") or "").strip()
        if t and t not in NOT_PLACEMENTS and t not in out:
            out.append(t)
    return out


def mockup_of(variant):
    for f in variant.get("files") or []:
        if f.get("type") == "preview":
            return f.get("preview_url") or f.get("url") or f.get("thumbnail_url")
    return None


# ---------------------------------------------------------------- images
def save_image(url, base, download=True):
    if not url:
        return ""
    if not download:
        return url
    os.makedirs(IMG_DIR, exist_ok=True)
    h = hashlib.sha1(url.encode()).hexdigest()[:10]
    try:
        from PIL import Image  # optional
    except ImportError:
        Image = None
    ext = ".webp" if Image else os.path.splitext(url.split("?")[0])[1].lower() or ".png"
    name = f"{base}-{h}{ext}"
    dest = os.path.join(IMG_DIR, name)
    if not os.path.exists(dest):
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
        if Image:
            im = Image.open(io.BytesIO(raw))
            im = im.convert("RGBA") if im.mode in ("P", "LA", "RGBA") else im.convert("RGB")
            im.thumbnail((900, 900))
            im.save(dest, "WEBP", quality=82, method=6)
        else:
            open(dest, "wb").write(raw)
    return IMG_WEB + name


# ---------------------------------------------------------------- quick store (public, no token)
QS_HOST = re.compile(r"^https://[a-z0-9-]+\.printful\.me/?", re.I)


def config_store_url():
    """merchStoreUrl from assets/js/config.js, or ''."""
    if not os.path.exists(CONFIG_JS):
        return ""
    m = re.search(r"merchStoreUrl\s*:\s*[\"']([^\"']*)[\"']", open(CONFIG_JS, encoding="utf-8").read())
    return m.group(1).strip() if m else ""


def quick_store_base(url):
    m = QS_HOST.match(url or "")
    return m.group(0).rstrip("/") if m else ""


def qs_page(url):
    """A Quick Store page's data: it ships its props as JSON in <div id="app" data-page="...">."""
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                page = r.read().decode("utf-8", errors="replace")
            break
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise Stop(f"{url} isn't there (404). Is the Quick Store link in config.js right?")
            if attempt == 3 or e.code < 500 and e.code != 429:
                raise Stop(f"The Quick Store page {url} answered {e.code}.")
        except urllib.error.URLError as e:
            if attempt == 3:
                raise Stop(f"Could not reach the Quick Store ({e.reason}).")
        time.sleep(5 * (attempt + 1))
    m = re.search(r'<div[^>]*\bid="app"[^>]*\bdata-page="([^"]*)"', page)
    if not m:
        raise Stop(f"{url} doesn't look like a Printful Quick Store page any more. "
                   "Printful may have changed it; use --source api with a token instead.")
    return json.loads(htmlmod.unescape(m.group(1)))


def match_catalog_variant(cat, color, size):
    def norm(x):
        return re.sub(r"\s+", " ", (x or "").strip().lower())
    for cv in cat.get("variants") or []:
        if norm(cv.get("color")) == norm(color) and norm(cv.get("size")) == norm(size):
            return cv
    if norm(size) in ("one size", ""):
        for cv in cat.get("variants") or []:
            if norm(cv.get("color")) == norm(color):
                return cv
    return None


def quick_store_products(base, args, per_product, keep_imgs):
    home = qs_page(base + "/")
    props = home.get("props") or {}
    store = (props.get("storeData") or {}).get("storeName") or ""
    if (props.get("storeData") or {}).get("isStoreEnabled") is False:
        raise Stop("The Quick Store is switched off in Printful, so there's nothing to sell yet.")
    listed = props.get("products") or []
    print(f"Found {len(listed)} products in the Quick Store {store!r}.")
    products = []
    for item in listed:
        slug = item.get("slug") or slugify(item.get("name") or "")
        time.sleep(0.5)  # be gentle with Printful's servers
        detail = (qs_page(f"{base}/product/{slug}").get("props") or {}).get("product") or {}
        pvs = [v for v in detail.get("productVariants") or [] if v.get("isInStock")]
        if not pvs:
            print(f"  skip {item.get('name')!r}: nothing in stock right now")
            continue
        cat_id = detail.get("printfulProductId") or item.get("printfulProductId")
        cat = catalog_product(cat_id) if cat_id else {"product": {}, "variants": []}
        cprod = cat.get("product") or {}
        colors, sizes, variants, prices = [], [], [], []
        for v in pvs:
            color = (v.get("color") or "").strip()
            size = (v.get("size") or "").strip()
            price = float(v.get("price") or 0)
            if price > 0:
                prices.append(price)
            if size and size not in sizes:
                sizes.append(size)
            if not any(c["name"] == color for c in colors):
                mock = next((m.get("url") for m in v.get("mockups") or [] if m.get("url")), "") or item.get("imageUrl")
                img = save_image(mock, f"{slugify(slug)}-{slugify(color or 'main')}", not args.no_download)
                if img.startswith(IMG_WEB):
                    keep_imgs.add(img[len(IMG_WEB):])
                colors.append({"name": color, "hex": v.get("colorCode") or "", "image": img})
            cv = match_catalog_variant(cat, color, size)
            variants.append({
                "id": v["id"],
                "catalogVariantId": cv["id"] if cv else None,
                "color": color,
                "size": size,
                "price": f"{price:.2f}",
                "placements": [],
            })
        sizes.sort(key=size_key)
        name = (detail.get("name") or item.get("name") or "").strip()
        pid = detail.get("id") or item.get("id")
        buy = (per_product.get(str(pid)) or per_product.get(name) or per_product.get(slug)
               or f"{base}/product/{slug}")
        products.append({
            "id": pid,
            "slug": slugify(slug),
            "name": name,
            "category": category_for(cprod),
            "blank": cprod.get("type_name") or cprod.get("title") or "",
            "catalogProductId": cat_id,
            "image": colors[0]["image"] if colors else "",
            "colors": [c for c in colors if c["name"]],
            "sizes": sizes,
            "price": {"min": min(prices) if prices else None, "max": max(prices) if prices else None,
                      "currency": "USD"},
            "buyUrl": buy,
            "variants": variants,
        })
        print(f"  {name}: {len(colors)} color(s), {len(sizes)} size(s), "
              f"{'$%.2f' % min(prices) if prices else 'no price yet'}")
    return store, products


# ---------------------------------------------------------------- sync
def pick_store(token):
    forced = os.environ.get("PRINTFUL_STORE_ID", "").strip()
    stores = request("GET", "/stores", token).get("result") or []
    if isinstance(stores, dict):
        stores = [stores]
    if forced:
        return int(forced), next((s for s in stores if str(s.get("id")) == forced), {"id": forced})
    if not stores:
        return None, {}
    if len(stores) == 1:
        return stores[0]["id"], stores[0]
    print("Your Printful account has more than one store:")
    best, best_n = None, -1
    for s in stores:
        res = request("GET", "/store/products?limit=1", token, s["id"])
        n = (res.get("paging") or {}).get("total", len(res.get("result") or []))
        print(f"  {s.get('id')}  {s.get('name')!r}  type={s.get('type')}  products={n}")
        quick = "quick" in str(s.get("type", "")).lower()
        if n > best_n or (n == best_n and quick):
            best, best_n = s, n
    print(f"Using {best.get('name')!r} (most products). Set PRINTFUL_STORE_ID to pick another.")
    return best["id"], best


def list_products(token, store_id):
    out, offset = [], 0
    while True:
        res = request("GET", f"/store/products?limit=100&offset={offset}", token, store_id)
        batch = res.get("result") or []
        out += batch
        total = (res.get("paging") or {}).get("total", len(out))
        offset += len(batch)
        if not batch or offset >= total:
            return out


def sync_source(args):
    """'quickstore' (base url) or 'api'. Auto: the Quick Store in config.js wins, since that's
    where the Buy buttons go; the API is the fallback for other store types."""
    base = quick_store_base(args.quick_store or config_store_url())
    if args.source == "quickstore":
        if not base:
            raise Stop("No Quick Store link: set merchStoreUrl in assets/js/config.js to your "
                       "https://<name>.printful.me/ link, or pass --quick-store.")
        return "quickstore", base
    if args.source == "api":
        return "api", ""
    if base:
        return "quickstore", base
    if os.environ.get("PRINTFUL_TOKEN", "").strip():
        return "api", ""
    return None, ""


def api_products(args, per_product, keep_imgs):
    token = need_token()
    store_id, store = pick_store(token)
    summaries = list_products(token, store_id)
    print(f"Found {len(summaries)} products in Printful.")
    products, used_slugs = [], set()
    for s in summaries:
        if s.get("is_ignored"):
            continue
        detail = request("GET", f"/store/products/{s['id']}", token, store_id)["result"]
        sp, svs = detail["sync_product"], detail["sync_variants"]
        svs = [v for v in svs if not v.get("is_ignored")
               and (v.get("availability_status") in (None, "", "active"))]
        if not svs:
            print(f"  skip {sp['name']!r}: no variants available right now")
            continue
        cat_id = (svs[0].get("product") or {}).get("product_id")
        cat = catalog_product(cat_id) if cat_id else {"product": {}, "variants": []}
        cprod = cat.get("product") or {}
        hexes = {cv["id"]: cv.get("color_code") for cv in cat.get("variants") or []}

        slug = slugify(sp["name"])
        n = 2
        while slug in used_slugs:
            slug, n = f"{slugify(sp['name'])}-{n}", n + 1
        used_slugs.add(slug)

        colors, sizes, variants, prices = [], [], [], []
        for v in svs:
            color = (v.get("color") or "").strip()
            size = (v.get("size") or "").strip()
            price = float(v.get("retail_price") or 0)
            if price > 0:
                prices.append(price)
            if size and size not in sizes:
                sizes.append(size)
            if not any(c["name"] == color for c in colors):
                img_url = mockup_of(v) or sp.get("thumbnail_url") or (v.get("product") or {}).get("image")
                img = save_image(img_url, f"{slug}-{slugify(color or 'main')}", not args.no_download)
                if img.startswith(IMG_WEB):
                    keep_imgs.add(img[len(IMG_WEB):])
                colors.append({"name": color, "hex": hexes.get(v.get("variant_id")) or "", "image": img})
            variants.append({
                "id": v["id"],
                "catalogVariantId": v.get("variant_id"),
                "color": color,
                "size": size,
                "price": f"{price:.2f}",
                "placements": placements_of(v),
            })
        sizes.sort(key=size_key)
        currency = svs[0].get("currency") or "USD"
        buy = per_product.get(str(sp["id"])) or per_product.get(sp["name"]) or per_product.get(slug) or ""
        products.append({
            "id": sp["id"],
            "slug": slug,
            "name": sp["name"],
            "category": category_for(cprod),
            "blank": cprod.get("type_name") or cprod.get("title") or "",
            "catalogProductId": cat_id,
            "image": colors[0]["image"] if colors else "",
            "colors": [c for c in colors if c["name"]] or [],
            "sizes": sizes,
            "price": {"min": min(prices) if prices else None, "max": max(prices) if prices else None,
                      "currency": currency},
            "buyUrl": buy,
            "variants": variants,
        })
        print(f"  {sp['name']}: {len(colors)} color(s), {len(sizes)} size(s), "
              f"{'$%.2f' % min(prices) if prices else 'no price yet'}")

    return store.get("name") or "", products


def cmd_sync(args):
    source, base = sync_source(args)
    if not source:
        raise Stop("Nothing to sync from yet: set merchStoreUrl in assets/js/config.js to your "
                   "Quick Store link, or set PRINTFUL_TOKEN.")
    links = load_links()
    per_product = links.get("products") or {}
    hide = {str(h).strip().lower() for h in links.get("hide") or []}
    if source == "quickstore":
        store, products = quick_store_products(base, args, per_product, set())
    else:
        store, products = api_products(args, per_product, set())
    shown = []
    for p in products:
        if {str(p["id"]), p["name"].lower(), p["slug"]} & hide:
            print(f"  hidden on the site (data/merch-links.json): {p['name']} ({p['id']})")
        else:
            shown.append(p)
    products = shown
    keep_imgs = {img[len(IMG_WEB):] for p in products for img in [p["image"]] + [c["image"] for c in p["colors"]]
                 if img.startswith(IMG_WEB)}
    if not products:
        raise Stop("Found no products to show, so data/merch.js was left as it was.")

    data = {"source": "printful-quick-store" if source == "quickstore" else "printful",
            "store": store, "products": products}
    old = read_merch_js() or {}
    old_cmp = {k: v for k, v in old.items() if k != "updated"}
    if old_cmp == data:
        print("No changes since the last sync.")
    else:
        data["updated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        write_merch_js(data)
        print(f"Wrote data/merch.js with {len(products)} products.")

    # drop mockups that no product uses any more
    if not args.no_download and os.path.isdir(IMG_DIR):
        for f in os.listdir(IMG_DIR):
            if f not in keep_imgs and f != ".gitkeep":
                os.remove(os.path.join(IMG_DIR, f))


# ---------------------------------------------------------------- prices
def estimated_cost(cat, catalog_variant_id, placements, buffer):
    """Printful base cost for the blank + one print area, plus each extra print area."""
    base = None
    for cv in cat.get("variants") or []:
        if cv["id"] == catalog_variant_id:
            base = float(cv.get("price") or 0)
    if base is None:
        return None
    extra = {}
    for f in (cat.get("product") or {}).get("files") or []:
        extra[f.get("id")] = float(f.get("additional_price") or 0)
        extra.setdefault(f.get("type"), float(f.get("additional_price") or 0))
    adds = sorted(extra.get(p, 0.0) for p in placements)
    # the first print area is in the base price; every other one is extra
    return round(base + sum(adds[1:]) + buffer, 2)


def suggest_price(cost, margin, min_profit, fee_pct, fee_fixed, step):
    need_profit = (cost + fee_fixed + min_profit) / (1 - fee_pct)
    need_margin = (cost + fee_fixed) / (1 - fee_pct - margin)
    p = max(need_profit, need_margin)
    return math.ceil(p / step - 1e-9) * step


def cmd_prices(args):
    data = read_merch_js()
    if not data or not data.get("products"):
        raise Stop("data/merch.js has no products yet. Run sync first.")
    rows, prices = [], {}
    for p in data["products"]:
        cat = catalog_product(p["catalogProductId"])
        for v in p["variants"]:
            cost = (estimated_cost(cat, v["catalogVariantId"], v.get("placements") or [], args.buffer)
                    if v.get("catalogVariantId") else None)
            if cost is None:
                print(f"  can't price {p['name']} {v['color']} {v['size']}: blank not in catalog", file=sys.stderr)
                continue
            new = suggest_price(cost, args.margin, args.min_profit, args.fee_pct, args.fee_fixed, args.step)
            fees = new * args.fee_pct + args.fee_fixed
            prices[str(v["id"])] = f"{new:.2f}"
            rows.append({
                "product": p["name"], "color": v["color"], "size": v["size"],
                "est_cost": f"{cost:.2f}", "now": v["price"], "suggested": f"{new:.2f}",
                "card_fees": f"{fees:.2f}", "profit": f"{new - fees - cost:.2f}",
                "margin": f"{(new - fees - cost) / new:.0%}",
            })
    with open(PRICES_JSON, "w", encoding="utf-8") as f:
        json.dump({"rule": {k: getattr(args, k) for k in ("margin", "min_profit", "fee_pct", "fee_fixed", "step", "buffer")},
                   "prices": prices}, f, indent=2)
        f.write("\n")
    print(f"Wrote data/merch-prices.json ({len(prices)} variants). Nothing changed in Printful yet.")
    if args.report:
        if os.path.abspath(args.report).startswith(ROOT + os.sep):
            raise Stop("Keep the cost report outside this public repo.")
        with open(args.report, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
            w.writeheader()
            w.writerows(rows)
        print(f"Private cost/profit table: {args.report}")
    else:
        seen = set()
        for r in rows:  # one line per product+price, so the table stays short
            key = (r["product"], r["suggested"])
            if key in seen:
                continue
            seen.add(key)
            print(f"  {r['product'][:38]:38} {r['size'] or '-':>5}  cost ~${r['est_cost']:>6}  "
                  f"now ${r['now']:>6}  -> ${r['suggested']:>6}  profit ${r['profit']:>6} ({r['margin']})")


def cmd_apply(args):
    data = read_merch_js() or {"products": []}
    if data.get("source") == "printful-quick-store":
        raise Stop("These products came from the Quick Store page, whose ids the API doesn't use. "
                   "Change the prices in Printful: Stores > your Quick Store > Products > Edit. "
                   "The next sync shows them on the site.")
    if not os.path.exists(PRICES_JSON):
        raise Stop("data/merch-prices.json isn't there yet. Run the prices command first.")
    want = json.load(open(PRICES_JSON, encoding="utf-8"))["prices"]
    token = need_token()
    store_id, _ = pick_store(token)
    changed = 0
    for p in data["products"]:
        detail = request("GET", f"/store/products/{p['id']}", token, store_id)["result"]
        allv = detail["sync_variants"]
        body, diffs = [], 0
        for v in allv:  # every existing variant id must be sent, or Printful deletes it
            new = want.get(str(v["id"]))
            item = {"id": v["id"]}
            if new and abs(float(new) - float(v.get("retail_price") or 0)) > 0.004:
                item["retail_price"] = new
                diffs += 1
            body.append(item)
        if not diffs:
            continue
        print(f"  {p['name']}: {diffs} price(s) to change")
        if not args.yes:
            continue
        request("PUT", f"/store/products/{p['id']}", token, store_id, {"sync_variants": body})
        after = request("GET", f"/store/products/{p['id']}", token, store_id)["result"]["sync_variants"]
        if len(after) != len(allv):
            raise Stop(f"Stopped: {p['name']} had {len(allv)} variants before and {len(after)} after. "
                       "Check it in Printful before running this again.")
        changed += diffs
        time.sleep(7)  # Printful allows 10 product edits a minute
    if args.yes:
        print(f"Updated {changed} prices in Printful.")
    else:
        print("Dry run: nothing changed. Add --yes to update Printful.")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("sync", help="pull products from Printful into data/merch.js")
    s.add_argument("--no-download", action="store_true", help="link to Printful's mockups instead of saving them")
    s.add_argument("--source", choices=["auto", "quickstore", "api"], default="auto",
                   help="where to read products (default: the Quick Store in config.js, else the API)")
    s.add_argument("--quick-store", help="Quick Store link, instead of merchStoreUrl in config.js")
    s.add_argument("--if-ready", "--if-token", action="store_true", dest="if_ready",
                   help="exit quietly when there's no Quick Store link and no token yet")
    p = sub.add_parser("prices", help="suggest profitable retail prices")
    p.add_argument("--margin", type=float, default=0.40, help="profit as a share of the price (default 0.40)")
    p.add_argument("--min-profit", type=float, default=10.0, help="least profit per item in dollars (default 10)")
    p.add_argument("--fee-pct", type=float, default=0.029, help="card fee percent (Stripe 2.9%%)")
    p.add_argument("--fee-fixed", type=float, default=0.30, help="card fee per order (Stripe $0.30)")
    p.add_argument("--step", type=float, default=1.0, help="round prices up to this (default $1)")
    p.add_argument("--buffer", type=float, default=1.0, help="added to each estimated cost for safety (default $1)")
    p.add_argument("--report", help="write the private cost/profit CSV here (outside the repo)")
    a = sub.add_parser("apply-prices", help="push data/merch-prices.json into Printful")
    a.add_argument("--yes", action="store_true", help="really change Printful (otherwise a dry run)")
    args = ap.parse_args()
    try:
        if args.cmd == "sync":
            if args.if_ready and not sync_source(args)[0]:
                print("No Quick Store link and no PRINTFUL_TOKEN yet, so there's nothing to sync.")
                return 0
            cmd_sync(args)
        elif args.cmd == "prices":
            cmd_prices(args)
        else:
            cmd_apply(args)
    except Stop as e:
        print("STOP: " + str(e), file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
