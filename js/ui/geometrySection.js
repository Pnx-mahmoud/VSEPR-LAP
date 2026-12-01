import { GEOMETRIES, axe, findGeometry } from "../data/vseprData.js";
import { renderEquatorialPreferenceDiagram, renderHeroProgressionDiagram } from "./diagrams.js";

/**
 * Pure calculation helper for AXE Calculator (also unit-tested directly).
 */
export function evaluateAxeInput(bonding, lone) {
  if (!Number.isInteger(bonding) || !Number.isInteger(lone) || bonding < 0 || lone < 0) {
    return { ok: false, message: "Enter whole, non-negative numbers for X and E." };
  }
  const total = bonding + lone;
  if (total < 2 || total > 6) {
    return {
      ok: false,
      total,
      message: `Total domains = ${total}. This VSEPR laboratory covers 2 to 6 electron domains.`
    };
  }
  const match = findGeometry(bonding, lone);
  if (!match) {
    return {
      ok: false,
      total,
      message: `${axe(bonding, lone)} (${total} domains) is not a standard VSEPR geometry in this scope. Try 5 domains with 0–3 lone pairs, or 6 domains with 0–2 lone pairs.`
    };
  }
  return {
    ok: true,
    total,
    geometry: match,
    index: GEOMETRIES.indexOf(match)
  };
}

export function initGeometrySection({ onInspectGeometry }) {
  const fourDomDiagram = document.getElementById("fourDomainComparison");
  if (fourDomDiagram) {
    fourDomDiagram.innerHTML =
      renderHeroProgressionDiagram() +
      '<p class="diagram-caption">All three molecules have 4 electron domains (Tetrahedral electron geometry), yet their molecular geometries are Tetrahedral (CH₄), Trigonal Pyramidal (NH₃), and Bent (H₂O).</p>';
  }

  const fiveDomDiagram = document.getElementById("fiveDomainComparison");
  if (fiveDomDiagram) {
    fiveDomDiagram.innerHTML =
      renderEquatorialPreferenceDiagram() +
      '<p class="diagram-caption">In 5-domain trigonal bipyramidal arrangements, lone pairs always occupy equatorial sites first to minimize 90° repulsions.</p>';
  }

  // AXE Calculator
  const cn = document.getElementById("cn");
  const ce = document.getElementById("ce");
  const cgo = document.getElementById("cgo");
  const cout = document.getElementById("cout");
  const presets = document.getElementById("axePresets");

  function runCalc() {
    const x = Number(cn.value);
    const e = Number(ce.value);
    const res = evaluateAxeInput(x, e);

    if (!res.ok) {
      cout.innerHTML = `<span class="mu">${res.message}</span>`;
      return;
    }

    const g = res.geometry;
    cout.innerHTML = `
      <div class="row" style="margin:0 0 6px;">
        <span class="big">${axe(g.bonding, g.lone)}</span>
        <span class="tag">${g.hybridization}</span>
        <span class="tag">Total domains: ${res.total}</span>
      </div>
      <div><strong>Electron geometry:</strong> ${g.electronGeometry} &nbsp;·&nbsp; <strong>Molecular geometry:</strong> <strong>${g.molecularGeometry}</strong></div>
      <div class="mu" style="margin:4px 0 10px;">Ideal angles: ${g.idealAngles} &nbsp;·&nbsp; Observed (${g.example}): ${g.angles}</div>
      <button type="button" class="btn-primary btn-sm" data-calc-view="${res.index}">View ${g.example} in 3D</button>
    `;
  }

  if (cgo) cgo.addEventListener("click", runCalc);
  if (cn) cn.addEventListener("input", runCalc);
  if (ce) ce.addEventListener("input", runCalc);

  if (cout) {
    cout.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-calc-view]");
      if (btn) onInspectGeometry(Number(btn.dataset.calcView));
    });
  }

  if (presets) {
    const quick = [
      { label: "CO₂ (AX₂)", x: 2, e: 0 },
      { label: "SO₂ (AX₂E)", x: 2, e: 1 },
      { label: "NH₃ (AX₃E)", x: 3, e: 1 },
      { label: "H₂O (AX₂E₂)", x: 2, e: 2 },
      { label: "SF₄ (AX₄E)", x: 4, e: 1 },
      { label: "ClF₃ (AX₃E₂)", x: 3, e: 2 },
      { label: "XeF₄ (AX₄E₂)", x: 4, e: 2 }
    ];
    presets.innerHTML = quick
      .map(
        (p) =>
          `<button type="button" class="btn-sm btn-ghost" data-px="${p.x}" data-pe="${p.e}">${p.label}</button>`
      )
      .join("");
    presets.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-px]");
      if (!btn) return;
      cn.value = btn.dataset.px;
      ce.value = btn.dataset.pe;
      runCalc();
    });
  }

  runCalc();

  // Molecular Shape Cards with domain filter
  const shapeCards = document.getElementById("shapeCards");
  const shapeFilter = document.getElementById("shapeDomainFilter");
  let activeDomain = "all";

  function renderShapeCards() {
    const list =
      activeDomain === "all"
        ? GEOMETRIES
        : GEOMETRIES.filter((g) => String(g.stericNumber) === activeDomain);

    shapeCards.innerHTML = list
      .map((g) => {
        const idx = GEOMETRIES.indexOf(g);
        return `<article class="card">
          <div class="row" style="justify-content:space-between;margin:0 0 6px;">
            <span class="big">${axe(g.bonding, g.lone)}</span>
            <span class="tag">${g.hybridization} · ${g.stericNumber} domains</span>
          </div>
          <h3>${g.molecularGeometry}</h3>
          <div class="mu" style="font-size:13.5px;">
            Bonding domains (X): ${g.bonding} · Lone pairs (E): ${g.lone}<br>
            Electron geometry: ${g.electronGeometry}<br>
            Angles: ${g.angles} · Example: <strong>${g.example}</strong>
          </div>
          <p style="margin:10px 0 12px;font-size:14px;">${g.why}</p>
          <button type="button" class="btn-sm" data-shape-view="${idx}">View in 3D</button>
        </article>`;
      })
      .join("");
  }

  if (shapeFilter) {
    shapeFilter.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-dom]");
      if (!btn) return;
      activeDomain = btn.dataset.dom;
      shapeFilter.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b === btn));
      renderShapeCards();
    });
  }

  if (shapeCards) {
    shapeCards.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-shape-view]");
      if (btn) onInspectGeometry(Number(btn.dataset.shapeView));
    });
    renderShapeCards();
  }
}
