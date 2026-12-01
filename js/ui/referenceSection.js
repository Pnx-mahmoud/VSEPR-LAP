import { GEOMETRIES, GLOSSARY_TERMS, HYBRIDIZATIONS, axe } from "../data/vseprData.js";
import { renderMoleculeSVG } from "./diagrams.js";

export function initReferenceAndGlossary({ onInspectGeometry }) {
  // Visual Molecular Geometry Reference Grid
  const refGrid = document.getElementById("refCards");
  const refFilter = document.getElementById("refDomainFilter");
  let refDom = "all";

  function renderRefCards() {
    if (!refGrid) return;
    const items =
      refDom === "all" ? GEOMETRIES : GEOMETRIES.filter((g) => String(g.stericNumber) === refDom);

    refGrid.innerHTML = items
      .map((g) => {
        const idx = GEOMETRIES.indexOf(g);
        const svg = renderMoleculeSVG(g, {
          width: 220,
          height: 138,
          showLonePairs: true,
          showLabels: true,
          showAngles: true,
          angleModel: "observed"
        });
        return `<article class="card ref-card">
          <div class="row" style="justify-content:space-between;margin:0;">
            <span class="big">${axe(g.bonding, g.lone)}</span>
            <span class="tag">${g.stericNumber} domains (${g.hybridization})</span>
          </div>
          <h3>${g.molecularGeometry}</h3>
          <div class="ref-svg-box">${svg}</div>
          <div class="mu" style="font-size:13px;">
            <strong>Electron geometry:</strong> ${g.electronGeometry}<br>
            <strong>Bonding (X):</strong> ${g.bonding} · <strong>Lone pairs (E):</strong> ${g.lone}<br>
            <strong>Angles:</strong> <span class="mono">${g.angles}</span> <span class="mu">(ideal: ${g.idealAngles})</span><br>
            <strong>Examples:</strong> ${g.example}, ${g.moreExamples}
          </div>
          <button type="button" class="btn-sm" data-ref-view="${idx}">Inspect in 3D Lab</button>
        </article>`;
      })
      .join("");
  }

  if (refFilter) {
    refFilter.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-dom]");
      if (!btn) return;
      refDom = btn.dataset.dom;
      refFilter.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === btn));
      renderRefCards();
    });
  }

  if (refGrid) {
    refGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ref-view]");
      if (btn) onInspectGeometry(Number(btn.dataset.refView));
    });
    renderRefCards();
  }

  // Preserved Comparison Table (Search + Hybridization Filter + Clickable rows)
  const ts = document.getElementById("ts");
  const tf = document.getElementById("tf");
  const tb = document.getElementById("tb");

  if (tf) {
    tf.innerHTML =
      '<option value="">All hybridizations</option>' +
      Object.keys(HYBRIDIZATIONS)
        .map((k) => `<option value="${k}">${k} (${HYBRIDIZATIONS[k].dom} domains)</option>`)
        .join("");
  }

  function renderTable() {
    if (!tb) return;
    const query = (ts?.value || "").trim().toLowerCase();
    const hyb = tf?.value || "";

    const rows = GEOMETRIES.filter((g) => {
      if (hyb && g.hybridization !== hyb) return false;
      if (!query) return true;
      const haystack = `${axe(g.bonding, g.lone)} ${g.molecularGeometry} ${g.electronGeometry} ${g.example} ${g.moreExamples} ${g.hybridization}`.toLowerCase();
      return haystack.includes(query);
    });

    tb.innerHTML =
      rows
        .map((g) => {
          const idx = GEOMETRIES.indexOf(g);
          return `<tr class="clickable-row" tabindex="0" data-tbl-view="${idx}" title="Click to open ${g.example} in 3D Lab">
            <td><span class="tag">${g.hybridization}</span></td>
            <td class="mono"><strong>${axe(g.bonding, g.lone)}</strong></td>
            <td class="mono">${g.bonding}</td>
            <td class="mono">${g.lone}</td>
            <td>${g.electronGeometry}</td>
            <td><strong>${g.molecularGeometry}</strong></td>
            <td class="mono">${g.angles}</td>
            <td>${g.example}</td>
          </tr>`;
        })
        .join("") || '<tr><td colspan="8" class="mu">No matching VSEPR configurations found.</td></tr>';
  }

  if (ts) ts.addEventListener("input", renderTable);
  if (tf) tf.addEventListener("change", renderTable);
  if (tb) {
    tb.addEventListener("click", (e) => {
      const row = e.target.closest("[data-tbl-view]");
      if (row) onInspectGeometry(Number(row.dataset.tblView));
    });
    tb.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const row = e.target.closest("[data-tbl-view]");
        if (row) {
          e.preventDefault();
          onInspectGeometry(Number(row.dataset.tblView));
        }
      }
    });
    renderTable();
  }

  // Scientific Reference & Glossary
  const glossaryGrid = document.getElementById("glossaryGrid");
  if (glossaryGrid) {
    glossaryGrid.innerHTML = GLOSSARY_TERMS.map(
      (item) => `<article class="card">
        <h3>${item.term}</h3>
        <p class="mu" style="font-size:14px;">${item.definition}</p>
      </article>`
    ).join("");
  }
}
