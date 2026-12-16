/*
  Merch page: renders data/merch.js (written by tools/printful_merch.py from Printful).
  Buy buttons go to each product's buyUrl, or to SITE.merchStoreUrl from config.js.
  No frameworks, no build step.
*/
(function () {
  var M = window.MERCH || {}, S = window.SITE || {};
  var products = (M.products || []).filter(function (p) { return p && p.name; });
  var grid = document.getElementById("merch-grid");
  var empty = document.getElementById("merch-empty");
  var note = document.getElementById("merch-note");
  var catWrap = document.getElementById("m-cats");
  var activeCat = "";

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function money(v, cur) {
    if (v == null || isNaN(v)) return "";
    var whole = Math.abs(v - Math.round(v)) < 0.005;
    try {
      return new Intl.NumberFormat("en-US", { style: "currency", currency: cur || "USD", minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 }).format(v);
    } catch (e) { return "$" + (whole ? Math.round(v) : v.toFixed(2)); }
  }
  function priceText(p) {
    var pr = p.price || {};
    if (pr.min == null) return "";
    var low = money(pr.min, pr.currency);
    return pr.max != null && pr.max - pr.min > 0.004 ? "From " + low : low;
  }
  function sizeText(sizes) {
    if (!sizes || !sizes.length) return "";
    if (sizes.length === 1) return /one size/i.test(sizes[0]) ? "One size" : "Size " + sizes[0];
    return sizes[0] + " to " + sizes[sizes.length - 1];
  }
  function buyUrl(p) { return p.buyUrl || S.merchStoreUrl || ""; }

  if (!products.length) {
    empty.hidden = false;
    return;
  }
  note.hidden = false;

  /* type filter, only when there's more than one kind of thing */
  var cats = [];
  products.forEach(function (p) { if (p.category && cats.indexOf(p.category) === -1) cats.push(p.category); });
  if (cats.length > 1) {
    catWrap.hidden = false;
    ["All"].concat(cats).forEach(function (c) {
      var b = el("button", "chip", c);
      b.type = "button";
      b.setAttribute("aria-pressed", c === "All" ? "true" : "false");
      b.addEventListener("click", function () {
        activeCat = c === "All" ? "" : c;
        catWrap.querySelectorAll(".chip").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        grid.querySelectorAll(".merch-card").forEach(function (card) {
          card.hidden = !!activeCat && card.getAttribute("data-cat") !== activeCat;
        });
      });
      catWrap.appendChild(b);
    });
  }

  products.forEach(function (p, i) {
    var li = el("li", "merch-card card");
    li.setAttribute("data-cat", p.category || "");

    var fig = el("div", "merch-img");
    var img = el("img");
    img.src = p.image || (p.colors && p.colors[0] && p.colors[0].image) || "assets/img/ss-mark.png";
    img.alt = p.name + (p.colors && p.colors[0] && p.colors[0].name ? " in " + p.colors[0].name : "");
    img.loading = i < 3 ? "eager" : "lazy";
    img.decoding = "async";
    img.width = 900; img.height = 900;
    fig.appendChild(img);
    li.appendChild(fig);

    var body = el("div", "merch-body");
    if (p.category) body.appendChild(el("p", "merch-cat", p.category));
    body.appendChild(el("h3", "merch-name", p.name));

    var colors = (p.colors || []).filter(function (c) { return c.name; });
    if (colors.length) {
      var label = el("p", "merch-color", colors[0].name);
      if (colors.length > 1) {
        var sw = el("div", "swatches");
        sw.setAttribute("role", "group");
        sw.setAttribute("aria-label", "Colors for " + p.name);
        colors.forEach(function (c, k) {
          var b = el("button", "swatch");
          b.type = "button";
          b.title = c.name;
          b.setAttribute("aria-label", c.name);
          b.setAttribute("aria-pressed", k === 0 ? "true" : "false");
          if (c.hex) b.style.setProperty("--sw", c.hex);
          b.addEventListener("click", function () {
            if (c.image) { img.src = c.image; img.alt = p.name + " in " + c.name; }
            label.textContent = c.name;
            sw.querySelectorAll(".swatch").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
          });
          sw.appendChild(b);
        });
        body.appendChild(sw);
      }
      body.appendChild(label);
    }

    var sizes = sizeText(p.sizes);
    if (sizes) body.appendChild(el("p", "merch-sizes", /^(One size|Size )/.test(sizes) ? sizes : "Sizes " + sizes));

    var foot = el("div", "merch-foot");
    var price = el("span", "price", "");
    var pt = priceText(p);
    if (/^From /.test(pt)) {
      price.appendChild(el("small", "from", "From"));
      pt = pt.slice(5);
    }
    price.appendChild(document.createTextNode(pt));
    foot.appendChild(price);
    var url = buyUrl(p);
    var a = el("a", "btn primary small", url ? "Buy" : "Coming soon");
    if (url) {
      a.href = window.withUtm ? window.withUtm(url) : url;
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("data-track", "InitiateCheckout");
      a.setAttribute("data-item", p.name);
      a.setAttribute("aria-label", "Buy " + p.name);
    } else {
      a.href = "#";
      a.setAttribute("aria-disabled", "true");
    }
    foot.appendChild(a);
    body.appendChild(foot);
    li.appendChild(body);
    grid.appendChild(li);
  });

  /* Lets Google show the products with their prices */
  try {
    var ld = {
      "@context": "https://schema.org",
      "@type": "ItemList",
      itemListElement: products.map(function (p, i) {
        var item = { "@type": "Product", name: p.name, brand: { "@type": "Brand", name: "Seeing Sounds" } };
        if (p.image) item.image = new URL(p.image, location.href).href;
        if (p.price && p.price.min != null && buyUrl(p)) {
          item.offers = { "@type": "Offer", price: p.price.min.toFixed(2), priceCurrency: p.price.currency || "USD", availability: "https://schema.org/InStock", url: buyUrl(p) };
        }
        return { "@type": "ListItem", position: i + 1, item: item };
      })
    };
    var s = document.createElement("script");
    s.type = "application/ld+json";
    s.textContent = JSON.stringify(ld);
    document.head.appendChild(s);
  } catch (e) { /* structured data is a bonus, never a blocker */ }
})();
