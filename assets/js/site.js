// Site behaviour: theme toggle, publication filters, BibTeX & poster popups.
(function () {
  "use strict";

  // ---- Safe storage (some browsers block localStorage, e.g. Safari private mode)
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // ---- Theme toggle (the initial theme is set inline in <head> to avoid a flash)
  var toggle = document.getElementById("theme-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      store.set("theme", next);
    });
  }
  // Follow system changes as long as the visitor has not chosen manually
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onChange = function (e) { if (!store.get("theme")) document.documentElement.dataset.theme = e.matches ? "dark" : "light"; };
    if (mq.addEventListener) mq.addEventListener("change", onChange); else if (mq.addListener) mq.addListener(onChange);
  }

  // ---- Popup (one shared <dialog>)
  var dialog = null;
  function getDialog() {
    if (dialog) return dialog;
    dialog = document.createElement("dialog");
    dialog.innerHTML = '<div class="dhead"><h3></h3><button class="close" type="button" aria-label="Close">×</button></div><div class="dbody"></div>';
    document.body.appendChild(dialog);
    dialog.querySelector(".close").addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); }); // backdrop
    return dialog;
  }
  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }
  function openDialog(title, bodyNodes) {
    var d = getDialog();
    d.querySelector("h3").textContent = title;
    var body = d.querySelector(".dbody");
    body.innerHTML = "";
    bodyNodes.forEach(function (n) { body.appendChild(n); });
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }

  function openBibtex(btn) {
    var tpl = document.getElementById(btn.dataset.bibtex);
    if (!tpl) return;
    var text = (tpl.content ? tpl.content.textContent : tpl.textContent).trim();
    var pre = el("pre", {}, text);
    var foot = el("div", { "class": "dfoot" });
    var copy = el("button", { "class": "btn primary", type: "button" }, "Copy BibTeX");
    copy.addEventListener("click", function () {
      var done = function (msg) { copy.textContent = msg; setTimeout(function () { copy.textContent = "Copy BibTeX"; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done("Copied ✓"); }, function () { done("Select the text above to copy"); });
      } else {
        var r = document.createRange(); r.selectNodeContents(pre);
        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        done("Text selected, press Ctrl/Cmd+C");
      }
    });
    foot.appendChild(copy);
    openDialog("Cite: " + btn.dataset.title, [pre, foot]);
  }

  function openPoster(btn) {
    var img = el("img", { "class": "poster", src: btn.dataset.poster, alt: "Poster: " + btn.dataset.title });
    var foot = el("div", { "class": "dfoot" });
    foot.appendChild(el("a", { "class": "btn primary", href: btn.dataset.pdf }, "Open PDF ↗"));
    openDialog("Poster: " + btn.dataset.title, [img, foot]);
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-bibtex],[data-poster]");
    if (!b) return;
    if (b.dataset.bibtex) openBibtex(b); else openPoster(b);
  });

  // ---- Publication filters
  var filters = document.getElementById("filters");
  var pubs = document.getElementById("pubs");
  if (filters && pubs) {
    var valid = Array.prototype.map.call(filters.querySelectorAll(".filter"), function (b) { return b.dataset.f; });
    var apply = function (f) {
      filters.querySelectorAll(".filter").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.f === f)); });
      pubs.querySelectorAll(".yblock").forEach(function (sec) {
        var any = false;
        sec.querySelectorAll(".paper").forEach(function (p) {
          var show = f === "all" || (p.dataset.cats || "").split(" ").indexOf(f) !== -1;
          p.hidden = !show; any = any || show;
        });
        sec.hidden = !any;
      });
      var collab = document.getElementById("collab");
      if (collab) collab.hidden = f !== "all";
    };
    var fromHash = function () { var h = location.hash.slice(1); return valid.indexOf(h) !== -1 ? h : "all"; };
    filters.addEventListener("click", function (e) {
      var b = e.target.closest(".filter"); if (!b) return;
      history.replaceState(null, "", b.dataset.f === "all" ? location.pathname : "#" + b.dataset.f);
      apply(b.dataset.f);
    });
    window.addEventListener("hashchange", function () { apply(fromHash()); });
    apply(fromHash());
  }
})();
