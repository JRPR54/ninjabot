/* ==========================================================================
   JRPR Hub — Journal de Trading (100% local en localStorage + Exportar CSV)
   ========================================================================== */

(function () {
  "use strict";

  const { escapeHtml, formatCurrency, showToast } = window.JRPR;

  const STORAGE_KEY = "jrpr_hub_journal_v1";

  const EMOTIONS = [
    "Calma / Disciplinado",
    "FOMO",
    "Ansiedad",
    "Impaciencia",
    "Revenge trading",
    "Exceso de confianza",
    "Miedo",
    "Otro",
  ];

  // Trades ilustrativos marcados explícitamente como ejemplo (nunca se cargan sin acción del usuario)
  const EXAMPLE_TRADES = [
    {
      id: "ejemplo-1",
      fecha: "2026-01-12",
      activo: "SPY (Ejemplo)",
      direccion: "Long",
      entrada: 500,
      salida: 506,
      cantidad: 10,
      comisiones: 2,
      emocion: "Calma / Disciplinado",
      rating: "A",
      notas:
        "Ejemplo educativo: entrada siguiendo el plan previo y respetando el tamaño de posición definido.",
      ejemplo: true,
    },
    {
      id: "ejemplo-2",
      fecha: "2026-01-13",
      activo: "QQQ (Ejemplo)",
      direccion: "Long",
      entrada: 430,
      salida: 424.5,
      cantidad: 15,
      comisiones: 2.5,
      emocion: "FOMO",
      rating: "C",
      notas:
        "Ejemplo educativo: entrada tarde persiguiendo una vela grande sin esperar confirmación.",
      ejemplo: true,
    },
    {
      id: "ejemplo-3",
      fecha: "2026-01-14",
      activo: "EURUSD (Ejemplo)",
      direccion: "Short",
      entrada: 1.095,
      salida: 1.089,
      cantidad: 10000,
      comisiones: 4,
      emocion: "Calma / Disciplinado",
      rating: "A",
      notas:
        "Ejemplo educativo: riesgo acotado antes de abrir y salida en el objetivo planificado.",
      ejemplo: true,
    },
    {
      id: "ejemplo-4",
      fecha: "2026-01-15",
      activo: "AAPL (Ejemplo)",
      direccion: "Long",
      entrada: 192,
      salida: 189,
      cantidad: 10,
      comisiones: 1.5,
      emocion: "Impaciencia",
      rating: "B",
      notas:
        "Ejemplo educativo: idea razonable, pero entrada antes del nivel planeado.",
      ejemplo: true,
    },
  ];

  let trades = [];
  let ratingFilter = "Todos";
  let searchFilter = "";

  function computeTradeMetrics(direction, entry, exit, qty, fees) {
    const e = Number(entry);
    const x = Number(exit);
    const q = Number(qty);
    const f = Number(fees) || 0;

    if (!isFinite(e) || !isFinite(x) || !isFinite(q) || e <= 0 || x <= 0 || q <= 0) {
      return { valid: false, pnl: 0, returnPct: 0 };
    }

    const gross = direction === "Short" ? (e - x) * q : (x - e) * q;
    const pnl = Math.round((gross - f) * 100) / 100;
    const returnPct =
      Math.round(((direction === "Short" ? (e - x) / e : (x - e) / e) * 100) * 100) /
      100;

    return { valid: true, pnl: pnl, returnPct: returnPct };
  }

  function loadTrades() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(function (t) {
        const calc = computeTradeMetrics(
          t.direccion,
          t.entrada,
          t.salida,
          t.cantidad,
          t.comisiones
        );
        return Object.assign({}, t, {
          pnl: typeof t.pnl === "number" ? t.pnl : calc.pnl,
          returnPct: typeof t.returnPct === "number" ? t.returnPct : calc.returnPct,
        });
      });
    } catch (_) {
      return [];
    }
  }

  function saveTrades() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trades));
    } catch (_) {
      showToast("No se pudo guardar en localStorage (espacio lleno o modo privado).");
    }
  }

  function computeStats(list) {
    const total = list.length;
    let wins = 0;
    let losses = 0;
    let breakeven = 0;
    let totalPnl = 0;

    const byEmotion = {};
    const byRating = {
      A: { count: 0, pnl: 0 },
      B: { count: 0, pnl: 0 },
      C: { count: 0, pnl: 0 },
    };

    list.forEach(function (t) {
      const pnl = Number(t.pnl) || 0;
      totalPnl += pnl;
      if (pnl > 0) wins += 1;
      else if (pnl < 0) losses += 1;
      else breakeven += 1;

      const emo = t.emocion || "Sin especificar";
      if (!byEmotion[emo]) {
        byEmotion[emo] = { count: 0, pnl: 0, lossesCount: 0, grossLoss: 0 };
      }
      byEmotion[emo].count += 1;
      byEmotion[emo].pnl += pnl;
      if (pnl < 0) {
        byEmotion[emo].lossesCount += 1;
        byEmotion[emo].grossLoss += pnl;
      }

      if (byRating[t.rating]) {
        byRating[t.rating].count += 1;
        byRating[t.rating].pnl += pnl;
      }
    });

    totalPnl = Math.round(totalPnl * 100) / 100;
    const winRate = total > 0 ? Math.round((wins / total) * 1000) / 10 : null;

    // Peor fuga: emoción con mayor impacto negativo neto; si todas son >= 0, revisa pérdidas brutas por emoción o Rating C.
    let worstLeak = null;
    Object.keys(byEmotion).forEach(function (emo) {
      const entry = byEmotion[emo];
      if (entry.pnl < 0) {
        if (!worstLeak || entry.pnl < worstLeak.pnl) {
          worstLeak = {
            label: emo,
            pnl: Math.round(entry.pnl * 100) / 100,
            count: entry.count,
          };
        }
      }
    });

    if (!worstLeak && byRating.C.pnl < 0) {
      worstLeak = {
        label: "Ejecución Rating C",
        pnl: Math.round(byRating.C.pnl * 100) / 100,
        count: byRating.C.count,
      };
    }

    return {
      total: total,
      wins: wins,
      losses: losses,
      breakeven: breakeven,
      totalPnl: totalPnl,
      winRate: winRate,
      worstLeak: worstLeak,
      byEmotion: byEmotion,
      byRating: byRating,
    };
  }

  function renderStats() {
    const stats = computeStats(trades);

    const totalEl = document.getElementById("stat-total");
    const totalSubEl = document.getElementById("stat-total-sub");
    const wrEl = document.getElementById("stat-winrate");
    const wrSubEl = document.getElementById("stat-winrate-sub");
    const pnlEl = document.getElementById("stat-pnl");
    const pnlSubEl = document.getElementById("stat-pnl-sub");
    const leakEl = document.getElementById("stat-leak");
    const leakSubEl = document.getElementById("stat-leak-sub");

    if (totalEl) totalEl.textContent = String(stats.total);
    if (totalSubEl) {
      totalSubEl.textContent =
        stats.total > 0
          ? stats.wins + "G · " + stats.losses + "P · " + stats.breakeven + "BE"
          : "Registra tu primer trade";
    }

    if (wrEl) {
      wrEl.textContent = stats.winRate !== null ? stats.winRate + "%" : "—";
    }
    if (wrSubEl) {
      wrSubEl.textContent =
        stats.total > 0
          ? stats.wins + " de " + stats.total + " trades en positivo"
          : "Sin datos todavía";
    }

    if (pnlEl) {
      pnlEl.textContent = stats.total > 0 ? formatCurrency(stats.totalPnl) : "$0.00";
      pnlEl.className =
        "stat-value" +
        (stats.totalPnl > 0
          ? " is-positive"
          : stats.totalPnl < 0
          ? " is-negative"
          : "");
    }
    if (pnlSubEl) {
      pnlSubEl.textContent =
        stats.total > 0 ? "Neto después de comisiones" : "Cálculo automático";
    }

    if (leakEl && leakSubEl) {
      if (stats.worstLeak) {
        leakEl.textContent = stats.worstLeak.label;
        leakEl.className = "stat-value is-negative";
        leakSubEl.textContent =
          formatCurrency(stats.worstLeak.pnl) +
          " (" +
          stats.worstLeak.count +
          (stats.worstLeak.count === 1 ? " trade)" : " trades)");
      } else {
        leakEl.textContent = stats.total > 0 ? "Sin fugas" : "—";
        leakEl.className = "stat-value";
        leakSubEl.textContent =
          stats.total > 0
            ? "Ninguna emoción con saldo neto negativo"
            : "Detecta qué emoción te cuesta más";
      }
    }

    renderBreakdowns(stats);
  }

  function renderBreakdowns(stats) {
    const ratingList = document.getElementById("breakdown-rating");
    const emotionList = document.getElementById("breakdown-emotion");

    if (ratingList) {
      const labels = {
        A: "Rating A — Plan respetado",
        B: "Rating B — Parcial",
        C: "Rating C — Fuera de plan",
      };
      ratingList.innerHTML = ["A", "B", "C"]
        .map(function (key) {
          const item = stats.byRating[key];
          const cls =
            item.pnl > 0 ? "is-positive" : item.pnl < 0 ? "is-negative" : "";
          return (
            '<li class="breakdown-item">' +
            "<span>" +
            escapeHtml(labels[key]) +
            " (" +
            item.count +
            ")</span>" +
            '<strong class="tabular ' +
            cls +
            '" style="color:' +
            (item.pnl > 0
              ? "var(--positive)"
              : item.pnl < 0
              ? "var(--negative)"
              : "var(--text-secondary)") +
            '">' +
            formatCurrency(item.pnl) +
            "</strong>" +
            "</li>"
          );
        })
        .join("");
    }

    if (emotionList) {
      const entries = Object.keys(stats.byEmotion)
        .map(function (name) {
          return {
            name: name,
            count: stats.byEmotion[name].count,
            pnl: Math.round(stats.byEmotion[name].pnl * 100) / 100,
          };
        })
        .sort(function (a, b) {
          return a.pnl - b.pnl;
        });

      if (!entries.length) {
        emotionList.innerHTML =
          '<li class="breakdown-item"><span style="color:var(--text-muted)">Aún no hay emociones registradas.</span></li>';
      } else {
        emotionList.innerHTML = entries
          .map(function (item) {
            return (
              '<li class="breakdown-item">' +
              "<span>" +
              escapeHtml(item.name) +
              " (" +
              item.count +
              ")</span>" +
              '<strong class="tabular" style="color:' +
              (item.pnl > 0
                ? "var(--positive)"
                : item.pnl < 0
                ? "var(--negative)"
                : "var(--text-secondary)") +
              '">' +
              formatCurrency(item.pnl) +
              "</strong>" +
              "</li>"
            );
          })
          .join("");
      }
    }
  }

  function renderExampleBanner() {
    const banner = document.getElementById("example-banner");
    if (!banner) return;
    const hasExamples = trades.some(function (t) {
      return Boolean(t.ejemplo);
    });
    banner.hidden = !hasExamples;
  }

  function ratingBadgeClass(rating) {
    if (rating === "A") return "badge-green";
    if (rating === "B") return "badge-gold";
    return "badge-red";
  }

  function renderTrades() {
    const listEl = document.getElementById("trades-list");
    const exportBtn = document.getElementById("btn-export-csv");
    const clearAllBtn = document.getElementById("btn-clear-all");

    if (exportBtn) exportBtn.disabled = trades.length === 0;
    if (clearAllBtn) clearAllBtn.disabled = trades.length === 0;

    renderExampleBanner();

    if (!listEl) return;

    const query = searchFilter.trim().toLowerCase();
    const filtered = trades.filter(function (t) {
      const matchRating = ratingFilter === "Todos" || t.rating === ratingFilter;
      if (!matchRating) return false;
      if (!query) return true;
      const hay = [t.activo, t.emocion, t.notas, t.direccion, t.fecha]
        .join(" ")
        .toLowerCase();
      return hay.indexOf(query) !== -1;
    });

    if (!trades.length) {
      listEl.innerHTML =
        '<div class="empty-state">' +
        "<h3>Tu Journal está limpio y listo</h3>" +
        "<p>Registra tu primer trade en el formulario. Todo se guarda únicamente en este dispositivo (<code>localStorage</code>) y puedes exportarlo a CSV cuando quieras.</p>" +
        '<button type="button" class="btn btn-secondary btn-sm" id="btn-load-examples-empty">Cargar 4 trades de ejemplo para probar</button>' +
        "</div>";

      const btn = document.getElementById("btn-load-examples-empty");
      if (btn) btn.addEventListener("click", loadExampleTrades);
      return;
    }

    if (!filtered.length) {
      listEl.innerHTML =
        '<div class="empty-state">' +
        "<h3>Sin coincidencias</h3>" +
        "<p>Ningún trade coincide con el filtro actual.</p>" +
        "</div>";
      return;
    }

    listEl.innerHTML = filtered
      .map(function (t) {
        const pnlCls =
          t.pnl > 0 ? "is-positive" : t.pnl < 0 ? "is-negative" : "";
        const dirBadge =
          t.direccion === "Long" ? "badge-info" : "badge-neutral";

        return (
          '<article class="trade-card">' +
          '<div class="trade-top">' +
          '<div class="trade-title-row">' +
          '<span class="trade-symbol">' +
          escapeHtml(t.activo) +
          "</span>" +
          '<span class="badge ' +
          dirBadge +
          '">' +
          escapeHtml(t.direccion) +
          "</span>" +
          '<span class="badge ' +
          ratingBadgeClass(t.rating) +
          '">Rating ' +
          escapeHtml(t.rating) +
          "</span>" +
          '<span class="badge badge-neutral">' +
          escapeHtml(t.emocion) +
          "</span>" +
          (t.ejemplo
            ? '<span class="badge badge-example">Ejemplo</span>'
            : "") +
          "</div>" +
          '<div class="trade-pnl ' +
          pnlCls +
          '">' +
          formatCurrency(t.pnl) +
          "</div>" +
          "</div>" +
          '<div class="trade-details">' +
          "<span>Entrada: <strong>" +
          escapeHtml(t.entrada) +
          "</strong></span>" +
          "<span>Salida: <strong>" +
          escapeHtml(t.salida) +
          "</strong></span>" +
          "<span>Cantidad: <strong>" +
          escapeHtml(t.cantidad) +
          "</strong></span>" +
          "<span>Comisiones: <strong>$" +
          Number(t.comisiones || 0).toFixed(2) +
          "</strong></span>" +
          "<span>Retorno: <strong>" +
          (t.returnPct > 0 ? "+" : "") +
          Number(t.returnPct || 0).toFixed(2) +
          "%</strong></span>" +
          "</div>" +
          (t.notas
            ? '<p class="trade-notes">' + escapeHtml(t.notas) + "</p>"
            : "") +
          '<div class="trade-footer">' +
          "<span>Fecha: " +
          escapeHtml(t.fecha) +
          "</span>" +
          '<button type="button" class="btn btn-danger-ghost btn-sm" data-delete-id="' +
          escapeHtml(t.id) +
          '">Eliminar</button>' +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    listEl.querySelectorAll("[data-delete-id]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-delete-id");
        trades = trades.filter(function (item) {
          return item.id !== id;
        });
        saveTrades();
        renderAll();
        showToast("Trade eliminado del journal.");
      });
    });
  }

  function renderAll() {
    renderStats();
    renderTrades();
  }

  function updatePnlPreview() {
    const dir = document.getElementById("trade-direction").value;
    const entry = document.getElementById("trade-entry").value;
    const exit = document.getElementById("trade-exit").value;
    const qty = document.getElementById("trade-qty").value;
    const fees = document.getElementById("trade-fees").value;
    const previewEl = document.getElementById("pnl-preview-val");

    if (!previewEl) return;

    const calc = computeTradeMetrics(dir, entry, exit, qty, fees);
    if (!calc.valid) {
      previewEl.textContent = "$0.00";
      previewEl.style.color = "var(--text-muted)";
      return;
    }

    previewEl.textContent =
      formatCurrency(calc.pnl) +
      " (" +
      (calc.returnPct > 0 ? "+" : "") +
      calc.returnPct.toFixed(2) +
      "%)";
    previewEl.style.color =
      calc.pnl > 0
        ? "var(--positive)"
        : calc.pnl < 0
        ? "var(--negative)"
        : "var(--text-primary)";
  }

  function loadExampleTrades() {
    const existingIds = new Set(
      trades.map(function (t) {
        return t.id;
      })
    );
    const toAdd = EXAMPLE_TRADES.filter(function (ex) {
      return !existingIds.has(ex.id);
    }).map(function (ex) {
      const calc = computeTradeMetrics(
        ex.direccion,
        ex.entrada,
        ex.salida,
        ex.cantidad,
        ex.comisiones
      );
      return Object.assign({}, ex, {
        pnl: calc.pnl,
        returnPct: calc.returnPct,
      });
    });

    if (!toAdd.length) {
      showToast("Los trades de ejemplo ya están cargados.");
      return;
    }

    trades = toAdd.concat(trades);
    saveTrades();
    renderAll();
    showToast("Se cargaron " + toAdd.length + " trades etiquetados como Ejemplo.");
  }

  function clearExampleTrades() {
    const before = trades.length;
    trades = trades.filter(function (t) {
      return !t.ejemplo;
    });
    if (trades.length !== before) {
      saveTrades();
      renderAll();
      showToast("Trades de ejemplo eliminados.");
    }
  }

  function csvSafeCell(value, isText) {
    let str = String(value == null ? "" : value);
    // Protección básica contra inyección de fórmulas en hojas de cálculo para campos de texto
    if (isText && /^[=+\-@]/.test(str)) {
      str = "'" + str;
    }
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function exportToCsv() {
    if (!trades.length) {
      showToast("No hay trades para exportar.");
      return;
    }

    const headers = [
      "Fecha",
      "Activo",
      "Direccion",
      "Entrada",
      "Salida",
      "Cantidad",
      "Comisiones",
      "PnL_USD",
      "Retorno_Pct",
      "Emocion",
      "Rating",
      "Ejemplo",
      "Notas",
    ];

    const rows = trades.map(function (t) {
      return [
        csvSafeCell(t.fecha, true),
        csvSafeCell(t.activo, true),
        csvSafeCell(t.direccion, true),
        csvSafeCell(t.entrada, false),
        csvSafeCell(t.salida, false),
        csvSafeCell(t.cantidad, false),
        csvSafeCell(Number(t.comisiones || 0).toFixed(2), false),
        csvSafeCell(Number(t.pnl || 0).toFixed(2), false),
        csvSafeCell(Number(t.returnPct || 0).toFixed(2), false),
        csvSafeCell(t.emocion, true),
        csvSafeCell(t.rating, true),
        csvSafeCell(t.ejemplo ? "Si" : "No", true),
        csvSafeCell(t.notas || "", true),
      ].join(",");
    });

    const csvContent = "\uFEFF" + headers.join(",") + "\r\n" + rows.join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().slice(0, 10);

    const link = document.createElement("a");
    link.href = url;
    link.download = "jrpr-journal-" + today + ".csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);

    showToast("CSV exportado correctamente.");
  }

  function initJournal() {
    trades = loadTrades();

    const dateInput = document.getElementById("trade-date");
    if (dateInput && !dateInput.value) {
      dateInput.value = new Date().toISOString().slice(0, 10);
    }

    const emotionSelect = document.getElementById("trade-emotion");
    if (emotionSelect && emotionSelect.options.length === 0) {
      EMOTIONS.forEach(function (emo) {
        const opt = document.createElement("option");
        opt.value = emo;
        opt.textContent = emo;
        emotionSelect.appendChild(opt);
      });
    }

    [
      "trade-direction",
      "trade-entry",
      "trade-exit",
      "trade-qty",
      "trade-fees",
    ].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("input", updatePnlPreview);
        el.addEventListener("change", updatePnlPreview);
      }
    });

    const form = document.getElementById("trade-form");
    if (form) {
      form.addEventListener("submit", function (event) {
        event.preventDefault();

        const fecha = document.getElementById("trade-date").value;
        const activo = document
          .getElementById("trade-symbol")
          .value.trim()
          .toUpperCase();
        const direccion = document.getElementById("trade-direction").value;
        const entrada = parseFloat(document.getElementById("trade-entry").value);
        const salida = parseFloat(document.getElementById("trade-exit").value);
        const cantidad = parseFloat(document.getElementById("trade-qty").value);
        const comisiones =
          parseFloat(document.getElementById("trade-fees").value) || 0;
        const emocion = document.getElementById("trade-emotion").value;
        const ratingInput = form.querySelector('input[name="rating"]:checked');
        const rating = ratingInput ? ratingInput.value : "A";
        const notas = document.getElementById("trade-notes").value.trim();

        const calc = computeTradeMetrics(
          direccion,
          entrada,
          salida,
          cantidad,
          comisiones
        );

        if (!activo || !fecha || !calc.valid) {
          showToast("Completa fecha, activo y valores numéricos válidos mayores a 0.");
          return;
        }

        const newTrade = {
          id: "tr-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7),
          fecha: fecha,
          activo: activo,
          direccion: direccion,
          entrada: entrada,
          salida: salida,
          cantidad: cantidad,
          comisiones: comisiones,
          pnl: calc.pnl,
          returnPct: calc.returnPct,
          emocion: emocion,
          rating: rating,
          notas: notas,
          ejemplo: false,
        };

        trades.unshift(newTrade);
        saveTrades();
        renderAll();

        form.reset();
        if (dateInput) dateInput.value = new Date().toISOString().slice(0, 10);
        const defaultRating = form.querySelector('input[name="rating"][value="A"]');
        if (defaultRating) defaultRating.checked = true;
        updatePnlPreview();
        showToast("Trade guardado en tu dispositivo.");
      });
    }

    document.querySelectorAll("[data-filter-rating]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        ratingFilter = btn.getAttribute("data-filter-rating") || "Todos";
        document.querySelectorAll("[data-filter-rating]").forEach(function (b) {
          b.classList.toggle(
            "is-active",
            b.getAttribute("data-filter-rating") === ratingFilter
          );
        });
        renderTrades();
      });
    });

    const searchInput = document.getElementById("journal-search");
    if (searchInput) {
      searchInput.addEventListener("input", function (event) {
        searchFilter = event.target.value || "";
        renderTrades();
      });
    }

    const btnExport = document.getElementById("btn-export-csv");
    if (btnExport) btnExport.addEventListener("click", exportToCsv);

    const btnLoadExamples = document.getElementById("btn-load-examples");
    if (btnLoadExamples) btnLoadExamples.addEventListener("click", loadExampleTrades);

    const btnClearExamples = document.getElementById("btn-clear-examples");
    if (btnClearExamples) btnClearExamples.addEventListener("click", clearExampleTrades);

    const btnClearAll = document.getElementById("btn-clear-all");
    if (btnClearAll) {
      btnClearAll.addEventListener("click", function () {
        if (!trades.length) return;
        if (
          window.confirm(
            "¿Seguro que deseas borrar todos los trades guardados en este dispositivo? Puedes exportar a CSV antes."
          )
        ) {
          trades = [];
          saveTrades();
          renderAll();
          showToast("Journal vaciado.");
        }
      });
    }

    updatePnlPreview();
    renderAll();
  }

  document.addEventListener("DOMContentLoaded", initJournal);
})();
