/*
  Beat store: renders data/beats.js, plays previews, filters, and opens the license picker.
  No frameworks, no build step. Works by double-clicking store.html.
*/
(function () {
  var BEATS = window.BEATS || [], LICENSES = window.LICENSES || [];
  var list = document.getElementById("beat-list");
  var empty = document.getElementById("beat-empty");
  var search = document.getElementById("f-search");
  var tempo = document.getElementById("f-tempo");
  var tagWrap = document.getElementById("f-tags");
  var audio = new Audio();
  audio.preload = "none";
  var current = null; // id of the beat loaded in the player
  var activeTag = "";

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function hue(str) { // stable color per title, inside the Vice City range: violet > pink > red > sunset
    var h = 0; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
    return (265 + (h % 125)) % 360;
  }
  function fmt(t) {
    if (!isFinite(t)) return "0:00";
    var m = Math.floor(t / 60), s = Math.floor(t % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  function lowestPrice() {
    var p = LICENSES.filter(function (l) { return l.price != null; }).map(function (l) { return l.price; });
    return p.length ? Math.min.apply(null, p) : null;
  }
  function tempoBucket(bpm) {
    if (!bpm) return "";
    if (bpm < 100) return "slow"; if (bpm < 140) return "mid"; return "fast";
  }

  /* ---------- filters ---------- */
  var tags = {};
  BEATS.forEach(function (b) { (b.tags || []).forEach(function (t) { tags[t] = true; }); });
  Object.keys(tags).sort().forEach(function (t) {
    var b = el("button", "chip", t);
    b.type = "button";
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", function () {
      activeTag = activeTag === t ? "" : t;
      tagWrap.querySelectorAll(".chip").forEach(function (c) { c.setAttribute("aria-pressed", c.textContent === activeTag ? "true" : "false"); });
      render();
    });
    tagWrap.appendChild(b);
  });
  search.addEventListener("input", render);
  tempo.addEventListener("change", render);

  /* ---------- list ---------- */
  function render() {
    var q = search.value.trim().toLowerCase(), tb = tempo.value;
    list.innerHTML = "";
    var shown = 0, from = lowestPrice();
    BEATS.forEach(function (b, i) {
      if (q && (b.title + " " + (b.key || "") + " " + (b.tags || []).join(" ")).toLowerCase().indexOf(q) === -1) return;
      if (tb && tempoBucket(b.bpm) !== tb) return;
      if (activeTag && (b.tags || []).indexOf(activeTag) === -1) return;
      shown++;

      var li = el("li", "beat");
      li.dataset.id = b.id;
      if (current === b.id) li.classList.add("is-current");

      var art = el("div", "beat-art");
      var h = hue(b.title);
      art.style.background = "radial-gradient(circle at 30% 25%, hsl(" + h + " 100% 64%), transparent 60%), linear-gradient(135deg, hsl(" + h + " 95% 52%), hsl(" + ((h + 320) % 360) + " 80% 22%))";
      art.setAttribute("aria-hidden", "true");

      var play = el("button", "beat-play");
      play.type = "button";
      play.setAttribute("aria-label", "Play preview of " + b.title);
      play.innerHTML = '<span class="icon-play" aria-hidden="true"></span>';
      if (!b.preview) { // no file listed in data/beats.js yet: say so on the card, not only in a hover tooltip
        play.disabled = true;
        play.title = "Preview coming soon";
        play.setAttribute("aria-label", "Preview of " + b.title + " coming soon");
        li.classList.add("no-preview");
      }
      play.addEventListener("click", function () { toggle(b); });
      art.appendChild(play);

      var meta = el("div", "beat-meta");
      meta.appendChild(el("span", "beat-num", String(i + 1).padStart(2, "0")));
      meta.appendChild(el("h3", "beat-title", b.title));
      var facts = [];
      if (b.bpm) facts.push(b.bpm + " BPM");
      if (b.key) facts.push(b.key);
      var sub = el("p", "beat-facts", facts.join(" · "));
      meta.appendChild(sub);
      var tg = el("div", "beat-tags");
      (b.tags || []).forEach(function (t) { tg.appendChild(el("span", "tag", t)); });
      if (!b.preview) tg.appendChild(el("span", "tag tag-soon", "Preview soon"));
      meta.appendChild(tg);

      var buy = el("button", "btn primary beat-buy", from != null ? "From $" + from : "Licenses");
      buy.type = "button";
      buy.addEventListener("click", function () { openLicenses(b); });

      li.appendChild(art); li.appendChild(meta); li.appendChild(buy);
      list.appendChild(li);
    });
    empty.hidden = shown !== 0;
  }

  /* ---------- player ---------- */
  var bar = document.getElementById("player");
  var pTitle = document.getElementById("p-title");
  var pBtn = document.getElementById("p-toggle");
  var pSeek = document.getElementById("p-seek");
  var pTime = document.getElementById("p-time");
  var pBuy = document.getElementById("p-buy");

  function beatById(id) {
    for (var i = 0; i < BEATS.length; i++) if (BEATS[i].id === id) return BEATS[i];
    return null;
  }
  function start() {
    if (audio.error) audio.load(); // retry a preview that failed to load
    var p = audio.play();
    if (p && p.catch) p.catch(function (err) {
      // NotAllowedError = the browser wants one more tap; the play button stays ready.
      // A missing or broken file is reported by the "error" listener below.
      if (err && ["NotAllowedError", "AbortError", "NotSupportedError"].indexOf(err.name) === -1 && window.console) console.warn("Preview did not start:", err);
    });
  }
  function toggle(b) {
    if (current === b.id) { audio.paused ? start() : audio.pause(); return; }
    current = b.id;
    bar.classList.remove("is-error");
    pSeek.value = 0; pTime.textContent = "0:00 / 0:00"; // don't show the last beat's position while the next one loads
    audio.src = b.preview;
    start();
    pTitle.textContent = b.title;
    bar.hidden = false;
    pBuy.onclick = function () { openLicenses(b); };
    document.querySelectorAll(".beat").forEach(function (n) { n.classList.toggle("is-current", n.dataset.id === b.id); });
  }
  function syncPlaying() {
    var playing = !audio.paused;
    pBtn.setAttribute("aria-label", playing ? "Pause" : "Play");
    pBtn.classList.toggle("is-playing", playing);
    document.querySelectorAll(".beat").forEach(function (n) {
      var on = n.dataset.id === current && playing;
      n.classList.toggle("is-playing", on);
      var btn = n.querySelector(".beat-play");
      if (btn && !btn.disabled) btn.setAttribute("aria-label", (on ? "Pause " : "Play preview of ") + n.querySelector(".beat-title").textContent);
    });
  }
  audio.addEventListener("play", syncPlaying);
  audio.addEventListener("pause", syncPlaying);
  audio.addEventListener("ended", syncPlaying);
  audio.addEventListener("playing", function () { bar.classList.remove("is-error"); });
  audio.addEventListener("error", function () {
    var b = beatById(current);
    if (!b) return;
    // Shown instead of failing silently: usually the file in data/beats.js isn't in assets/audio/ (or the name differs).
    pTitle.textContent = b.title + ": preview didn't load. Tap play to try again.";
    bar.classList.add("is-error");
    syncPlaying();
    if (window.console) console.warn("Preview failed to load:", b.preview, audio.error);
  });
  audio.addEventListener("timeupdate", function () {
    if (audio.duration) pSeek.value = (audio.currentTime / audio.duration) * 100;
    pTime.textContent = fmt(audio.currentTime) + " / " + fmt(audio.duration);
  });
  pBtn.addEventListener("click", function () {
    var b = beatById(current);
    if (!b) return;
    if (audio.error) { pTitle.textContent = b.title; bar.classList.remove("is-error"); }
    audio.paused ? start() : audio.pause();
  });
  pSeek.addEventListener("input", function () { if (audio.duration) audio.currentTime = (pSeek.value / 100) * audio.duration; });

  /* ---------- license picker ---------- */
  var dlg = document.getElementById("license-dialog");
  var dTitle = document.getElementById("ld-title");
  var dList = document.getElementById("ld-list");
  document.getElementById("ld-close").addEventListener("click", function () { dlg.close(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); }); // click outside

  function openLicenses(b) {
    dTitle.textContent = b.title;
    dList.innerHTML = "";
    LICENSES.forEach(function (l) {
      var card = el("li", "license");
      var head = el("div", "license-head");
      head.appendChild(el("h3", null, l.name));
      head.appendChild(el("span", "license-price", l.price != null ? "$" + l.price : "Make an offer"));
      card.appendChild(head);
      var ul = el("ul", "license-includes");
      l.includes.forEach(function (x) { ul.appendChild(el("li", null, x)); });
      card.appendChild(ul);

      var url = b.buy && b.buy[l.id];
      var a = el("a", "btn " + (l.id === "wav" ? "primary" : "ghost"));
      a.setAttribute("data-item", b.title + " / " + l.name);
      if (url) {
        a.href = window.withUtm ? window.withUtm(url) : url;
        a.textContent = "Buy " + l.name;
        a.setAttribute("data-track", "InitiateCheckout");
        a.rel = "noopener";
      } else {
        var subj = (l.price == null ? "Exclusive offer: " : "License request: ") + b.title + " (" + l.name + ")";
        var m = window.siteMailto ? window.siteMailto(subj) : "";
        a.textContent = l.price == null ? "Make an offer" : "Ask about this license";
        if (m) { a.href = m; a.setAttribute("data-track", "Contact"); }
        else { a.href = "#"; a.setAttribute("aria-disabled", "true"); a.title = "Add contactEmail in config.js"; }
      }
      card.appendChild(a);
      dList.appendChild(card);
    });
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }

  render();
})();
