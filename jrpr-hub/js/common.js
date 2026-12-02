/* ==========================================================================
   JRPR Hub — Utilidades compartidas y navegación
   ========================================================================== */

(function () {
  "use strict";

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeUrl(url) {
    if (typeof url !== "string") return "";
    const trimmed = url.trim();
    if (!trimmed) return "";
    if (
      trimmed.startsWith("https://") ||
      trimmed.startsWith("http://") ||
      /^[a-zA-Z0-9._/-]+\.html(#.*)?$/.test(trimmed)
    ) {
      return trimmed;
    }
    return "";
  }

  function formatCurrency(amount) {
    const num = Number(amount) || 0;
    const abs = Math.abs(num).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    if (num > 0) return "+$" + abs;
    if (num < 0) return "-$" + abs;
    return "$0.00";
  }

  let toastTimer = null;
  function showToast(message) {
    let el = document.getElementById("jrpr-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "jrpr-toast";
      el.className = "toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove("is-visible");
    }, 3000);
  }

  function initMobileNav() {
    const toggle = document.getElementById("nav-toggle");
    const nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    function closeNav() {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    }

    toggle.addEventListener("click", function () {
      const isOpen = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });

    document.addEventListener("click", function (event) {
      if (
        nav.classList.contains("is-open") &&
        !nav.contains(event.target) &&
        !toggle.contains(event.target)
      ) {
        closeNav();
      }
    });
  }

  async function hydrateLinks() {
    try {
      const response = await fetch("data/links.json", { cache: "no-store" });
      if (!response.ok) return;
      const links = await response.json();

      const map = {
        discord: links.discord && safeUrl(links.discord.url),
        instagram: links.instagram && safeUrl(links.instagram.url),
        youtube: links.youtube && safeUrl(links.youtube.url),
        tiktok: links.tiktok && safeUrl(links.tiktok.url),
      };

      Object.keys(map).forEach(function (key) {
        if (!map[key]) return;
        document
          .querySelectorAll('[data-link="' + key + '"]')
          .forEach(function (anchor) {
            anchor.setAttribute("href", map[key]);
          });
      });

      if (links.tiktok && links.tiktok.usuario) {
        document
          .querySelectorAll('[data-handle="tiktok"]')
          .forEach(function (node) {
            node.textContent = links.tiktok.usuario;
          });
      }
    } catch (_) {
      // Si falla la carga (por ejemplo al abrir con file://), se mantienen los enlaces por defecto del HTML.
    }
  }

  function setCurrentYear() {
    const year = String(new Date().getFullYear());
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = year;
    });
  }

  window.JRPR = {
    escapeHtml: escapeHtml,
    safeUrl: safeUrl,
    formatCurrency: formatCurrency,
    showToast: showToast,
  };

  document.addEventListener("DOMContentLoaded", function () {
    initMobileNav();
    hydrateLinks();
    setCurrentYear();
  });
})();
