/* ==========================================================================
   JRPR Hub — Noticias por categoría (lee data/noticias.json)
   ========================================================================== */

(function () {
  "use strict";

  const { escapeHtml, safeUrl } = window.JRPR;

  const CATEGORIES = ["Todas", "Alertas", "Calendario", "Mercado", "JRPR"];
  let allNews = [];
  let activeCategory = "Todas";
  let searchQuery = "";

  function categoryBadgeClass(categoria) {
    switch (categoria) {
      case "Alertas":
        return "badge-red";
      case "Calendario":
        return "badge-gold";
      case "Mercado":
        return "badge-info";
      case "JRPR":
        return "badge-green";
      default:
        return "badge-neutral";
    }
  }

  function renderFilters() {
    const container = document.getElementById("news-filters");
    if (!container) return;

    container.innerHTML = CATEGORIES.map(function (cat) {
      const count =
        cat === "Todas"
          ? allNews.length
          : allNews.filter(function (n) {
              return n.categoria === cat;
            }).length;

      return (
        '<button type="button" class="filter-btn' +
        (cat === activeCategory ? " is-active" : "") +
        '" data-cat="' +
        escapeHtml(cat) +
        '">' +
        escapeHtml(cat) +
        " (" +
        count +
        ")</button>"
      );
    }).join("");

    container.querySelectorAll(".filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activeCategory = btn.getAttribute("data-cat") || "Todas";
        renderFilters();
        renderNews();
      });
    });
  }

  function renderNews() {
    const grid = document.getElementById("news-grid");
    if (!grid) return;

    const query = searchQuery.trim().toLowerCase();
    const filtered = allNews.filter(function (item) {
      const matchesCat =
        activeCategory === "Todas" || item.categoria === activeCategory;
      if (!matchesCat) return false;
      if (!query) return true;
      const haystack = [
        item.titulo,
        item.resumen,
        item.categoria,
        item.fuenteNombre,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.indexOf(query) !== -1;
    });

    if (!filtered.length) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column: 1 / -1;">' +
        "<h3>No se encontraron noticias</h3>" +
        "<p>Prueba cambiando la categoría o borrando el filtro de búsqueda.</p>" +
        "</div>";
      return;
    }

    grid.innerHTML = filtered
      .map(function (item) {
        const sourceHref = safeUrl(item.fuenteUrl || "");
        const sourceName = item.fuenteNombre || "Ver fuente";

        return (
          '<article class="card news-card">' +
          '<div class="news-meta">' +
          '<div class="schedule-tags">' +
          '<span class="badge ' +
          categoryBadgeClass(item.categoria) +
          '">' +
          escapeHtml(item.categoria || "General") +
          "</span>" +
          (item.ejemplo
            ? '<span class="badge badge-example">Ejemplo</span>'
            : "") +
          "</div>" +
          '<span class="news-date">' +
          escapeHtml(item.fecha || "") +
          "</span>" +
          "</div>" +
          "<h3>" +
          escapeHtml(item.titulo || "") +
          "</h3>" +
          "<p>" +
          escapeHtml(item.resumen || "") +
          "</p>" +
          '<div class="news-source">' +
          '<span class="news-source-label">Fuente:</span>' +
          (sourceHref
            ? '<a class="news-source-link" href="' +
              escapeHtml(sourceHref) +
              '" target="_blank" rel="noopener noreferrer">' +
              escapeHtml(sourceName) +
              " &#8599;</a>"
            : '<span class="news-source-label">' +
              escapeHtml(sourceName) +
              "</span>") +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  async function loadNews() {
    const grid = document.getElementById("news-grid");
    const updatedLabel = document.getElementById("news-updated");
    const noticeBox = document.getElementById("news-notice");
    const searchInput = document.getElementById("news-search");

    if (searchInput) {
      searchInput.addEventListener("input", function (event) {
        searchQuery = event.target.value || "";
        renderNews();
      });
    }

    try {
      const response = await fetch("data/noticias.json", { cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();

      if (updatedLabel && data.actualizado) {
        updatedLabel.textContent = "Actualizado: " + data.actualizado;
      }

      if (noticeBox && (data.esEjemplo || data.nota)) {
        noticeBox.hidden = false;
        noticeBox.className = data.esEjemplo
          ? "notice-banner is-example"
          : "notice-banner";
        noticeBox.innerHTML =
          "<div><strong>" +
          (data.esEjemplo ? "Tarjetas de ejemplo:" : "Nota editorial:") +
          "</strong> " +
          escapeHtml(data.nota || "") +
          "</div>" +
          (data.esEjemplo
            ? '<span class="badge badge-example">Editable en data/noticias.json</span>'
            : "");
      }

      allNews = Array.isArray(data.noticias) ? data.noticias : [];
      renderFilters();
      renderNews();
    } catch (_) {
      if (grid) {
        grid.innerHTML =
          '<div class="empty-state" style="grid-column: 1 / -1;">' +
          "<h3>No se pudo cargar data/noticias.json</h3>" +
          "<p>Verifica que <code>data/noticias.json</code> tenga formato JSON válido y ábrelo desde Netlify o un servidor local (<code>python3 -m http.server</code>).</p>" +
          "</div>";
      }
    }
  }

  document.addEventListener("DOMContentLoaded", loadNews);
})();
