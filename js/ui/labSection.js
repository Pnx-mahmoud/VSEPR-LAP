import { GEOMETRIES, axe, findGeometry } from "../data/vseprData.js";
import { MoleculeViewport } from "../engine/moleculeRenderer.js";

export function initLabSection() {
  const wrap = document.getElementById("wrap");
  const vs = document.getElementById("vs");
  const mEl = document.getElementById("mEl");
  const mMo = document.getElementById("mMo");
  const bLP = document.getElementById("bLP");
  const aObs = document.getElementById("aObs");
  const aIdl = document.getElementById("aIdl");
  const bLab = document.getElementById("bLab");
  const bMult = document.getElementById("bMult");
  const bRes = document.getElementById("bRes");
  const bFs = document.getElementById("bFs");
  const bZi = document.getElementById("bZi");
  const bZo = document.getElementById("bZo");
  const bAuto = document.getElementById("bAuto");
  const vinfo = document.getElementById("vinfo");
  const stageBadge = document.getElementById("stageBadge");
  const stepperMsg = document.getElementById("stepperMsg");
  const xVal = document.getElementById("labXVal");
  const eVal = document.getElementById("labEVal");

  // Populate selector dropdown (all 13 configurations)
  vs.innerHTML = GEOMETRIES.map(
    (g, i) => `<option value="${i}">${axe(g.bonding, g.lone)} ${g.molecularGeometry} (${g.example})</option>`
  ).join("");

  let currentIndex = 9; // Preserve original default: XeF2 (index 9) or user-selected
  let mode = "mo"; // 'mo' | 'el'
  let showLonePairs = false;
  let angleModel = "observed";
  let showLabels = true;
  let showMultipleBonds = true;

  const viewport = new MoleculeViewport(wrap, {
    onStateChange: (st) => {
      bAuto.textContent = `Auto-rotate: ${st.autoRotate ? "on" : "off"}`;
      bAuto.setAttribute("aria-pressed", String(st.autoRotate));
    }
  });

  function syncUI() {
    const geom = GEOMETRIES[currentIndex];
    const isMol = mode === "mo";

    vs.value = String(currentIndex);
    xVal.textContent = String(geom.bonding);
    eVal.textContent = String(geom.lone);

    mEl.classList.toggle("on", !isMol);
    mMo.classList.toggle("on", isMol);
    mEl.setAttribute("aria-pressed", String(!isMol));
    mMo.setAttribute("aria-pressed", String(isMol));

    // Preserve lone pair toggle functionality while preventing layout jump in Electron mode
    if (isMol) {
      bLP.disabled = false;
      bLP.textContent = `Show lone pairs: ${showLonePairs ? "on" : "off"}`;
      bLP.setAttribute("aria-pressed", String(showLonePairs));
      bLP.title = "Toggle lone pair electron clouds in molecular geometry mode";
    } else {
      bLP.disabled = true;
      bLP.textContent = "Lone pairs: shown (electron mode)";
      bLP.setAttribute("aria-pressed", "true");
      bLP.title = "Electron geometry always displays all electron domains";
    }

    aObs.classList.toggle("on", angleModel === "observed");
    aIdl.classList.toggle("on", angleModel === "ideal");
    aObs.disabled = !isMol;
    aIdl.disabled = !isMol;

    bLab.textContent = `Labels & angles: ${showLabels ? "on" : "off"}`;
    bLab.setAttribute("aria-pressed", String(showLabels));

    if (geom.bondOrder > 1) {
      bMult.style.display = "";
      bMult.textContent = `Double bonds (σ+π): ${showMultipleBonds ? "on" : "off"}`;
    } else {
      bMult.style.display = "none";
    }

    bAuto.textContent = `Auto-rotate: ${viewport.state.autoRotate ? "on" : "off"}`;
    bAuto.setAttribute("aria-pressed", String(viewport.state.autoRotate));

    const effectiveAngles = isMol && angleModel === "observed" ? geom.observedNote : geom.idealAngles;
    stageBadge.textContent = `${axe(geom.bonding, geom.lone)} · ${
      isMol ? geom.molecularGeometry : `${geom.electronGeometry} (Electron Domains)`
    } · ${isMol && angleModel === "observed" ? "Observed Angles" : "Idealized Angles"}`;

    vinfo.innerHTML = `
      <div class="row" style="margin:0 0 8px;">
        <span class="big">${axe(geom.bonding, geom.lone)}</span>
        <span class="tag">${geom.hybridization}</span>
        <span class="tag">${geom.bonding} bonding · ${geom.lone} lone</span>
        <span class="tag amber">${geom.stericNumber} electron domains</span>
      </div>
      <dl class="info-kv">
        <dt>Electron geometry</dt>
        <dd>${geom.electronGeometry} (${geom.stericNumber} domains)</dd>
        <dt>Molecular geometry</dt>
        <dd><strong>${geom.molecularGeometry}</strong></dd>
        <dt>Bond angles</dt>
        <dd><span class="mono">${geom.angles}</span> <span class="mu">(${effectiveAngles})</span></dd>
        <dt>Representative example</dt>
        <dd><strong>${geom.example}</strong> <span class="mu">(also: ${geom.moreExamples})</span></dd>
        <dt>Polarity</dt>
        <dd>${geom.polarity}</dd>
      </dl>
      <p style="margin-top:8px;">${geom.why}</p>
      <p class="mu" style="font-size:13.5px;margin-top:6px;">${geom.compressionNote}</p>
    `;

    viewport.update({
      geom,
      mode,
      showLonePairs,
      angleModel,
      showLabels,
      showMultipleBonds
    });
  }

  function tryStepDomains(dx, dy) {
    const cur = GEOMETRIES[currentIndex];
    const nextX = cur.bonding + dx;
    const nextE = cur.lone + dy;
    const match = findGeometry(nextX, nextE);
    if (match) {
      stepperMsg.textContent = "";
      currentIndex = GEOMETRIES.indexOf(match);
      syncUI();
      return;
    }

    const total = nextX + nextE;
    if (nextX < 2) {
      stepperMsg.textContent = "At least 2 bonded atoms (X ≥ 2) are needed to form a VSEPR bond angle.";
    } else if (nextE < 0) {
      stepperMsg.textContent = "Lone pairs cannot be negative.";
    } else if (total > 6) {
      stepperMsg.textContent = `X=${nextX}, E=${nextE} gives ${total} domains, which exceeds the 2–6 domain VSEPR scope.`;
    } else {
      stepperMsg.textContent = `${axe(nextX, nextE)} (${total} domains) is outside the 13 standard molecular geometries modeled here.`;
    }
  }

  document.getElementById("labXMinus").addEventListener("click", () => tryStepDomains(-1, 0));
  document.getElementById("labXPlus").addEventListener("click", () => tryStepDomains(1, 0));
  document.getElementById("labEMinus").addEventListener("click", () => tryStepDomains(0, -1));
  document.getElementById("labEPlus").addEventListener("click", () => tryStepDomains(0, 1));

  vs.addEventListener("change", (e) => {
    stepperMsg.textContent = "";
    currentIndex = Number(e.target.value);
    syncUI();
  });

  mEl.addEventListener("click", () => {
    mode = "el";
    syncUI();
  });
  mMo.addEventListener("click", () => {
    mode = "mo";
    syncUI();
  });

  bLP.addEventListener("click", () => {
    showLonePairs = !showLonePairs;
    syncUI();
  });

  aObs.addEventListener("click", () => {
    angleModel = "observed";
    syncUI();
  });
  aIdl.addEventListener("click", () => {
    angleModel = "ideal";
    syncUI();
  });

  bLab.addEventListener("click", () => {
    showLabels = !showLabels;
    syncUI();
  });

  bMult.addEventListener("click", () => {
    showMultipleBonds = !showMultipleBonds;
    syncUI();
  });

  bRes.addEventListener("click", () => viewport.resetView());
  bZi.addEventListener("click", () => viewport.zoomBy(-0.9));
  bZo.addEventListener("click", () => viewport.zoomBy(0.9));

  bAuto.addEventListener("click", () => {
    viewport.setAutoRotate(!viewport.state.autoRotate);
    syncUI();
  });

  bFs.addEventListener("click", () => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else if (wrap.requestFullscreen) {
      wrap.requestFullscreen();
    }
  });

  syncUI();

  return {
    setActive(isActive) {
      viewport.setActive(isActive);
    },
    inspectIndex(idx) {
      if (idx >= 0 && idx < GEOMETRIES.length) {
        stepperMsg.textContent = "";
        currentIndex = idx;
        mode = "mo";
        viewport.resetView();
        syncUI();
      }
    }
  };
}
