/*
  Shared behavior for every page:
  1. Fills links from config.js (data-href="cheatcodesUrl", data-email, etc.)
  2. Loads Meta Pixel and GA4 only if their IDs are set in config.js
  3. Sends events: ViewContent (page), InitiateCheckout (buy clicks), Lead (free sampler), Contact (emails)
*/
(function () {
  var S = window.SITE || {};

  /* ---------- tracking ---------- */
  function loadMetaPixel(id) {
    /* Meta's standard base code */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", id);
    window.fbq("track", "PageView");
  }

  function loadGA4(id) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", id);
  }

  var GA_EVENT = { ViewContent: "view_item", InitiateCheckout: "begin_checkout", Lead: "generate_lead", Contact: "contact" };

  window.track = function (name, params) {
    params = params || {};
    try { if (window.fbq) window.fbq("track", name, params); } catch (e) { /* tracking must never break the page */ }
    try { if (window.gtag) window.gtag("event", GA_EVENT[name] || name, params); } catch (e) { }
  };

  if (S.metaPixelId) loadMetaPixel(S.metaPixelId);
  if (S.ga4Id) loadGA4(S.ga4Id);

  /* ---------- link wiring ---------- */
  function mailto(subject) {
    if (!S.contactEmail) return "";
    return "mailto:" + S.contactEmail + "?subject=" + encodeURIComponent(subject || "Working with YeahMel");
  }
  window.siteMailto = mailto;

  /* Pass the visitor's UTM tags through to checkout links, so you can match sales to ads */
  var utm = (function () {
    var keep = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
    var p = new URLSearchParams(window.location.search), out = [];
    keep.forEach(function (k) { if (p.get(k)) out.push(k + "=" + encodeURIComponent(p.get(k))); });
    if (out.length) { try { sessionStorage.setItem("utm", out.join("&")); } catch (e) { } return out.join("&"); }
    try { return sessionStorage.getItem("utm") || ""; } catch (e) { return ""; }
  })();
  window.withUtm = function (url) {
    if (!url || !utm || url.indexOf("mailto:") === 0) return url;
    return url + (url.indexOf("?") === -1 ? "?" : "&") + utm;
  };

  function wire() {
    /* data-href="configKey" -> link from config; data-fallback-subject -> email if link missing */
    document.querySelectorAll("[data-href]").forEach(function (a) {
      var url = S[a.getAttribute("data-href")];
      if (url) { a.href = window.withUtm(url); return; }
      var subj = a.getAttribute("data-fallback-subject");
      var m = subj ? mailto(subj) : "";
      if (m) { a.href = m; a.setAttribute("data-track", "Contact"); }
      else if (a.hasAttribute("data-hide-if-empty")) { a.hidden = true; }
      else { a.href = "#"; a.setAttribute("aria-disabled", "true"); a.title = "Link coming soon"; }
    });

    /* data-email="Subject line" -> mailto link */
    document.querySelectorAll("[data-email]").forEach(function (a) {
      var m = mailto(a.getAttribute("data-email"));
      if (m) a.href = m; else a.hidden = true;
    });

    /* data-show-if="configKey" -> hide the whole block when that setting is empty */
    document.querySelectorAll("[data-show-if]").forEach(function (el) {
      if (!S[el.getAttribute("data-show-if")]) el.hidden = true;
    });

    /* data-text="configKey" -> fills text */
    document.querySelectorAll("[data-text]").forEach(function (el) {
      var v = S[el.getAttribute("data-text")];
      if (v) el.textContent = v;
    });

    /* Event tracking on clicks */
    document.addEventListener("click", function (ev) {
      var el = ev.target.closest("[data-track]");
      if (!el || el.getAttribute("aria-disabled") === "true") return;
      window.track(el.getAttribute("data-track"), { content_name: el.getAttribute("data-item") || document.title });
    });

    /* Page-level ViewContent */
    var page = document.body.getAttribute("data-page");
    if (page === "cheatcodes" || page === "store" || page === "merch") window.track("ViewContent", { content_name: page });

    /* Mobile nav */
    var btn = document.querySelector(".nav-toggle"), nav = document.getElementById("site-nav");
    if (btn && nav) btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });

    /* Home hero: an equalizer skyline in front of the sunset, red > pink > violet like the Seeing Sounds app */
    var eq = document.querySelector(".eq");
    if (eq && !eq.children.length) {
      var stops = [[252, 1, 17], [251, 4, 110], [255, 45, 149], [192, 77, 255], [155, 92, 255], [255, 45, 149]];
      var n = window.innerWidth < 640 ? 28 : 56;
      for (var i = 0; i < n; i++) {
        var t = i / (n - 1) * (stops.length - 1), k = Math.min(Math.floor(t), stops.length - 2), f = t - k;
        var rgb = stops[k].map(function (v, j) { return Math.round(v + (stops[k + 1][j] - v) * f); });
        var x = i / n, h = 22 + 78 * (0.5 * Math.exp(-x * 1.4) + 0.5 * Math.abs(Math.sin(i * 1.7) * Math.sin(i * 0.31 + 1)));
        var bar = document.createElement("span");
        bar.style.setProperty("--c", "rgb(" + rgb.join(",") + ")");
        bar.style.setProperty("--h", Math.min(100, h).toFixed(1) + "%");
        bar.style.setProperty("--d", (0.55 + (i % 7) * 0.12).toFixed(2) + "s");
        bar.style.setProperty("--dl", (-(i * 0.13) % 2).toFixed(2) + "s");
        eq.appendChild(bar);
      }
    }

    /* Pink spotlight that follows the pointer, and the light inside cards */
    var spot = document.querySelector(".spot");
    var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (spot && !calm) window.addEventListener("pointermove", function (e) {
      spot.style.setProperty("--x", e.clientX + "px");
      spot.style.setProperty("--y", e.clientY + "px");
    }, { passive: true });
    document.addEventListener("pointermove", function (e) {
      var c = e.target.closest && e.target.closest(".card");
      if (!c) return;
      var r = c.getBoundingClientRect();
      c.style.setProperty("--mx", (e.clientX - r.left) + "px");
      c.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });

    /* Things arrive as they scroll into view */
    var rev = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && !calm) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
      }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
      rev.forEach(function (el) { io.observe(el); });
    } else rev.forEach(function (el) { el.classList.add("in"); });

    var y = document.getElementById("year");
    if (y) y.textContent = new Date().getFullYear();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wire); else wire();
})();
