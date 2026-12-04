/*!
 * TakaFlip — popup logic
 * Copyright (c) 2026 itsarmen
 * Released under the MIT License. See LICENSE.
 */
(function () {
  "use strict";

  var ext = typeof browser !== "undefined" ? browser : chrome;

  var API = "https://open.er-api.com/v6/latest/BDT";
  var CACHE_MS = 6 * 60 * 60 * 1000;
  // Approximate BDT -> currency fallbacks (used only when the API is unreachable).
  var FALLBACK = { USD: 1 / 120, GEL: 1 / 44 };

  var els = {
    usd: document.getElementById("usd"),
    gel: document.getElementById("gel"),
    reset: document.getElementById("reset"),
    status: document.getElementById("status"),
    rateInfo: document.getElementById("rate-info"),
    refresh: document.getElementById("refresh")
  };

  var cache = null;

  function formatPerUnit(currency) {
    var perBdt = cache.rates[currency];
    if (!perBdt) return "";
    var bdtPerUnit = 1 / perBdt;
    var digits = bdtPerUnit >= 100 ? 0 : 2;
    return "1 " + currency + " \u2248 \u09F3" +
      bdtPerUnit.toLocaleString("en-US", { maximumFractionDigits: digits });
  }

  function renderRates() {
    if (!cache) return;
    var when = cache.fallback
      ? "Offline estimate"
      : "Updated " + new Date(cache.ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    els.rateInfo.textContent =
      formatPerUnit("USD") + "   \u00B7   " + formatPerUnit("GEL") + "   \u00B7   " + when;
    els.rateInfo.classList.toggle("warn", !!cache.fallback);
  }

  function loadRates(force) {
    return ext.storage.local.get("ratesCache").then(function (stored) {
      var cached = stored.ratesCache;
      if (!force && cached && cached.rates && Date.now() - cached.ts < CACHE_MS) {
        cache = cached;
        return;
      }
      return fetch(API, { cache: "no-store" })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          return res.json();
        })
        .then(function (data) {
          if (data.result !== "success" || !data.rates || !data.rates.USD || !data.rates.GEL) {
            throw new Error("Invalid response");
          }
          cache = { ts: Date.now(), rates: { USD: data.rates.USD, GEL: data.rates.GEL } };
          return ext.storage.local.set({ ratesCache: cache });
        })
        .catch(function () {
          cache = { ts: 0, rates: FALLBACK, fallback: true };
        });
    });
  }

  function setStatus(text, kind) {
    els.status.textContent = text || "";
    els.status.className = "status" + (kind ? " " + kind : "");
  }

  function highlight(currency) {
    els.usd.classList.toggle("active", currency === "USD");
    els.gel.classList.toggle("active", currency === "GEL");
  }

  function isBikroy(url) {
    return /^https?:\/\/([a-z0-9-]+\.)*bikroy\.com\//i.test(url || "");
  }

  function getActiveTab() {
    return ext.tabs.query({ active: true, currentWindow: true }).then(function (tabs) {
      return tabs[0];
    });
  }

  function send(tabId, message) {
    return ext.tabs.sendMessage(tabId, message).catch(function () {
      return ext.tabs.executeScript(tabId, { file: "content.js" }).then(function () {
        return ext.tabs.sendMessage(tabId, message);
      });
    });
  }

  function apply(currency) {
    return getActiveTab().then(function (tab) {
      if (!tab || !isBikroy(tab.url)) {
        setStatus("Open a Bikroy page first.", "error");
        return;
      }
      return loadRates(false)
        .then(function () {
          var rate = cache.rates[currency];
          if (!rate) throw new Error("No rate");
          return send(tab.id, { type: "convert", currency: currency, rate: rate }).then(function () {
            return ext.storage.local.set({ active: true, currency: currency, rate: rate });
          });
        })
        .then(function () {
          highlight(currency);
          renderRates();
          setStatus("Prices now shown in " + currency + ".", "ok");
        })
        .catch(function () {
          setStatus("Could not access this page. Try reloading it.", "error");
        });
    });
  }

  function reset() {
    return getActiveTab()
      .then(function (tab) {
        if (tab && isBikroy(tab.url)) {
          return send(tab.id, { type: "reset" }).catch(function () {});
        }
      })
      .then(function () {
        return ext.storage.local.set({ active: false });
      })
      .then(function () {
        highlight(null);
        setStatus("Original BDT prices restored.", "ok");
      });
  }

  function init() {
    els.usd.addEventListener("click", function () { apply("USD"); });
    els.gel.addEventListener("click", function () { apply("GEL"); });
    els.reset.addEventListener("click", reset);
    els.refresh.addEventListener("click", function () {
      setStatus("Refreshing rate…", "");
      loadRates(true).then(function () {
        renderRates();
        setStatus("Rates refreshed.", "ok");
      });
    });

    ext.storage.local.get(["active", "currency"]).then(function (saved) {
      if (saved && saved.active && saved.currency) highlight(saved.currency);
    });

    loadRates(false).then(renderRates);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
