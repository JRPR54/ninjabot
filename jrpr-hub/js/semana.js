/* ==========================================================================
   JRPR Hub — "Esta semana en JRPR" (lee data/semana.json)
   ========================================================================== */

(function () {
  "use strict";

  const { escapeHtml, safeUrl } = window.JRPR;

  let allEvents = [];
  let activePlatform = "Todas";

  function platformBadgeClass(plataforma) {
    const name = String(plataforma || "").toLowerCase();
    if (name.includes("discord")) return "badge-info";
    if (name.includes("youtube")) return "badge-red";
    if (name.includes("instagram")) return "badge-gold";
    if (name.includes("tiktok")) return "badge-green";
    return "badge-neutral";
  }

  function renderFilters(events) {
    const container = document.getElementById("week-filters");
    if (!container) return;

    const platforms = ["Todas"];
    events.forEach(function (item) {
      if (item.plataforma && platforms.indexOf(item.plataforma) === -1) {
        platforms.push(item.plataforma);
      }
    });

    container.innerHTML = platforms
      .map(function (platform) {
        const isActive = platform === activePlatform;
        return (
          '<button type="button" class="filter-btn' +
          (isActive ? " is-active" : "") +
          '" data-platform="' +
          escapeHtml(platform) +
          '">' +
          escapeHtml(platform) +
          "</button>"
        );
      })
      .join("");

    container.querySelectorAll(".filter-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        activePlatform = btn.getAttribute("data-platform") || "Todas";
        renderFilters(allEvents);
        renderEvents();
      });
    });
  }

  function renderEvents() {
    const grid = document.getElementById("week-grid");
    if (!grid) return;

    const filtered =
      activePlatform === "Todas"
        ? allEvents
        : allEvents.filter(function (ev) {
            return ev.plataforma === activePlatform;
          });

    if (!filtered.length) {
      grid.innerHTML =
        '<div class="empty-state" style="grid-column: 1 / -1;">' +
        "<h3>No hay sesiones en esta categoría</h3>" +
        "<p>Prueba seleccionando otra plataforma o revisa el calendario completo.</p>" +
        "</div>";
      return;
    }

    grid.innerHTML = filtered
      .map(function (ev) {
        const url = safeUrl(ev.url || "");
        const isExternal = url.startsWith("http://") || url.startsWith("https://");
        const linkMarkup = url
          ? '<a class="schedule-link" href="' +
            escapeHtml(url) +
            '"' +
            (isExternal ? ' target="_blank" rel="noopener noreferrer"' : "") +
            ">" +
            (isExternal ? "Abrir en " + escapeHtml(ev.plataforma || "enlace") : "Ir a la sección") +
            " &rarr;</a>"
          : '<span class="schedule-time">Sin enlace externo</span>';

        return (
          '<article class="card schedule-card">' +
          '<div class="schedule-top">' +
          '<span class="schedule-day">' +
          escapeHtml(ev.dia || "Día") +
          "</span>" +
          '<span class="schedule-time">' +
          escapeHtml(ev.hora || "") +
          "</span>" +
          "</div>" +
          '<div class="schedule-tags">' +
          '<span class="badge ' +
          platformBadgeClass(ev.plataforma) +
          '">' +
          escapeHtml(ev.plataforma || "JRPR") +
          "</span>" +
          (ev.tipo
            ? '<span class="badge badge-neutral">' + escapeHtml(ev.tipo) + "</span>"
            : "") +
          (ev.ejemplo
            ? '<span class="badge badge-example">Ejemplo</span>'
            : "") +
          "</div>" +
          "<h3>" +
          escapeHtml(ev.titulo || "Sesión educativa") +
          "</h3>" +
          "<p>" +
          escapeHtml(ev.descripcion || "") +
          "</p>" +
          '<div class="schedule-footer">' +
          linkMarkup +
          "</div>" +
          "</article>"
        );
      })
      .join("");
  }

  async function loadSchedule() {
    const grid = document.getElementById("week-grid");
    const weekLabel = document.getElementById("week-label");
    const tzLabel = document.getElementById("week-tz");
    const noticeBox = document.getElementById("week-notice");

    try {
      const response = await fetch("data/semana.json", { cache: "no-store" });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const data = await response.json();

      if (weekLabel && data.semana) {
        weekLabel.textContent = data.semana;
      }
      if (tzLabel && data.zonaHoraria) {
        tzLabel.textContent = "Zona horaria: " + data.zonaHoraria;
      }

      if (noticeBox && (data.esEjemplo || data.nota)) {
        noticeBox.hidden = false;
        noticeBox.className = data.esEjemplo
          ? "notice-banner is-example"
          : "notice-banner";
        noticeBox.innerHTML =
          "<div><strong>" +
          (data.esEjemplo ? "Datos de ejemplo:" : "Nota de la semana:") +
          "</strong> " +
          escapeHtml(data.nota || "") +
          "</div>" +
          (data.esEjemplo
            ? '<span class="badge badge-example">Editable en data/semana.json</span>'
            : "");
      }

      allEvents = Array.isArray(data.eventos) ? data.eventos : [];
      renderFilters(allEvents);
      renderEvents();
    } catch (error) {
      if (grid) {
        grid.innerHTML =
          '<div class="empty-state" style="grid-column: 1 / -1;">' +
          "<h3>No se pudo cargar data/semana.json</h3>" +
          "<p>Verifica que el archivo <code>data/semana.json</code> tenga formato JSON válido y que estés viendo el sitio desde Netlify o un servidor local (por ejemplo <code>python3 -m http.server</code>).</p>" +
          "</div>";
      }
    }
  }

  document.addEventListener("DOMContentLoaded", loadSchedule);
})();
