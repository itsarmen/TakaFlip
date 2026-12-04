/*!
 * TakaFlip — Bikroy BDT → USD/GEL price converter
 * Copyright (c) 2026 itsarmen
 * Released under the MIT License. See LICENSE.
 */
(function () {
  "use strict";

  var ext = typeof browser !== "undefined" ? browser : chrome;

  // Matches "BDT 15,00,000", "BDT 1,20,00,000", "BDT 15 Lac", "BDT 1.5 crore", etc.
  var BDT_RE = /BDT\s*([\d,]+(?:\.\d+)?)\s*(lac|lakh|crore|cr|k)?/gi;
  var MULTIPLIER = { lac: 1e5, lakh: 1e5, crore: 1e7, cr: 1e7, k: 1e3 };

  var state = { active: false, currency: "USD", rate: null };
  var processed = new Set();
  var scheduled = false;

  function parseAmount(raw, unit) {
    var n = parseFloat(raw.replace(/,/g, ""));
    if (!isFinite(n)) return null;
    if (unit) n *= MULTIPLIER[unit.toLowerCase()] || 1;
    return n;
  }

  function formatMoney(value, currency) {
    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: currency,
        maximumFractionDigits: 0
      }).format(value);
    } catch (e) {
      return (currency === "USD" ? "$" : "GEL ") + Math.round(value).toLocaleString("en-US");
    }
  }

  function convertText(text) {
    if (!state.rate) return null;
    var changed = false;
    var out = text.replace(BDT_RE, function (match, raw, unit) {
      var bdt = parseAmount(raw, unit);
      if (bdt == null) return match;
      changed = true;
      return "\u2248 " + formatMoney(bdt * state.rate, state.currency);
    });
    return changed ? out : null;
  }

  function walk(root) {
    if (!state.active || !root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (node) {
        var value = node.nodeValue;
        if (!value || value.toUpperCase().indexOf("BDT") === -1) return NodeFilter.FILTER_REJECT;
        if (processed.has(node)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var original = node.nodeValue;
      var converted = convertText(original);
      if (converted != null) {
        node.__takaflipOriginal = original;
        node.nodeValue = converted;
        processed.add(node);
      }
    }
  }

  function reset() {
    state.active = false;
    processed.forEach(function (node) {
      if (node.__takaflipOriginal != null) {
        node.nodeValue = node.__takaflipOriginal;
        delete node.__takaflipOriginal;
      }
    });
    processed.clear();
  }

  function scheduleScan() {
    if (scheduled || !state.active) return;
    scheduled = true;
    window.requestAnimationFrame(function () {
      scheduled = false;
      walk(document.body);
    });
  }

  var observer = new MutationObserver(scheduleScan);

  function startObserving() {
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true
    });
  }

  function activate(currency, rate) {
    state.active = true;
    state.currency = currency;
    state.rate = rate;
    walk(document.body);
    startObserving();
  }

  ext.runtime.onMessage.addListener(function (message) {
    if (!message || !message.type) return;

    if (message.type === "convert") {
      activate(message.currency, message.rate);
      return Promise.resolve({ ok: true });
    }

    if (message.type === "reset") {
      observer.disconnect();
      reset();
      return Promise.resolve({ ok: true });
    }

    if (message.type === "status") {
      return Promise.resolve({ active: state.active, currency: state.currency });
    }
  });

  // Re-apply the user's saved choice on every Bikroy page load.
  ext.storage.local.get(["active", "currency", "rate"]).then(function (saved) {
    if (saved && saved.active && saved.currency && saved.rate) {
      activate(saved.currency, saved.rate);
    }
  });
})();
