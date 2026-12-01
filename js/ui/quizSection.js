import { GEOMETRIES, HYBRIDIZATIONS, axe } from "../data/vseprData.js";
import { renderMoleculeSVG } from "./diagrams.js";

const CATEGORY_LABELS = [
  "Hybridization",
  "Molecular Geometry",
  "AXE Notation",
  "Lone Pairs",
  "Bond Angles",
  "Visual Shape ID"
];

function shuffle(arr) {
  return arr
    .map((item) => [Math.random(), item])
    .sort((a, b) => a[0] - b[0])
    .map((pair) => pair[1]);
}

function pickDistractors(pool, correct) {
  return shuffle([...new Set(pool)].filter((x) => x !== correct)).slice(0, 3);
}

/**
 * Create a single question object preserving all 6 original question types.
 */
export function makeQuizQuestion(geom, type) {
  const ex = geom.example;
  const a = axe(geom.bonding, geom.lone);
  const hybPool = Object.keys(HYBRIDIZATIONS);
  const geomPool = GEOMETRIES.map((g) => g.molecularGeometry);
  const anglePool = GEOMETRIES.map((g) => g.angles);
  const axePool = GEOMETRIES.map((g) => axe(g.bonding, g.lone));

  const build = (q, correct, pool, explanation, visualGeom = null, hint = "") => ({
    type,
    category: CATEGORY_LABELS[type],
    q,
    correct,
    options: shuffle([correct, ...pickDistractors(pool, correct)]),
    explanation,
    visualGeom,
    hint,
    geomIndex: GEOMETRIES.indexOf(geom)
  });

  if (type === 0) {
    return build(
      `What is the hybridization label of the central atom in ${ex}?`,
      geom.hybridization,
      hybPool,
      `${ex} has AXE notation ${a}, which gives ${geom.stericNumber} electron domains (${geom.hybridization}).`
    );
  }
  if (type === 1) {
    return build(
      `What is the molecular geometry of ${ex} (${a})?`,
      geom.molecularGeometry,
      geomPool,
      `${geom.why} (${geom.electronGeometry} electron geometry → ${geom.molecularGeometry} molecular geometry.)`
    );
  }
  if (type === 2) {
    return build(
      `${ex} has ${geom.bonding} bonding domain(s) and ${geom.lone} lone pair(s) on the central atom. What is its AXE notation?`,
      a,
      axePool,
      `X counts bonded atoms (${geom.bonding}) and E counts lone pairs (${geom.lone}), giving ${a}.`
    );
  }
  if (type === 3) {
    return build(
      `How many lone pairs are on the central atom of ${ex} (${geom.molecularGeometry})?`,
      String(geom.lone),
      ["0", "1", "2", "3", "4"],
      `${ex} has AXE formula ${a}, so the central atom holds ${geom.lone} lone pair(s).`
    );
  }
  if (type === 4) {
    return build(
      `What are the approximate bond angle(s) in ${ex} (${geom.molecularGeometry})?`,
      geom.angles,
      anglePool,
      `${ex} (${geom.molecularGeometry}) has bond angle(s) of ${geom.angles}. ${geom.observedNote}.`
    );
  }

  return build(
    `Identify the molecular geometry shown below (lone pairs are hidden).`,
    geom.molecularGeometry,
    geomPool,
    `This is ${geom.molecularGeometry} (${a}, e.g. ${ex}). ${geom.why}`,
    geom,
    `AXE formula is ${a} (${geom.bonding} bonded atoms, ${geom.lone} lone pair${geom.lone === 1 ? "" : "s"}).`
  );
}

/**
 * Generate a balanced set of questions.
 * In default "all" mode with count 20, preserves priority inclusion of
 * hypervalent molecules PCl5, SF4, ClF3, XeF2, SF6, BrF5, XeF4.
 */
export function buildQuestionSet({ count = 20, scope = "all" } = {}) {
  let allowedGeometries = GEOMETRIES;
  let allowedTypes = [0, 1, 2, 3, 4, 5];

  if (scope === "basic") {
    allowedGeometries = GEOMETRIES.filter((g) => g.stericNumber <= 4);
  } else if (scope === "hypervalent") {
    allowedGeometries = GEOMETRIES.filter((g) => g.stericNumber >= 5);
  } else if (scope === "visual") {
    allowedTypes = [5];
    count = Math.min(count, GEOMETRIES.length);
  }

  const list = [];

  if (scope === "all" && count >= 13) {
    const needExamples = ["PCl₅", "SF₄", "ClF₃", "XeF₂", "SF₆", "BrF₅", "XeF₄"];
    for (const ex of needExamples) {
      const g = GEOMETRIES.find((item) => item.example === ex);
      if (g) {
        const t = allowedTypes[Math.floor(Math.random() * allowedTypes.length)];
        list.push(makeQuizQuestion(g, t));
      }
    }
  }

  const pool = shuffle(allowedGeometries.flatMap((g) => allowedTypes.map((t) => [g, t])));
  for (const [g, t] of pool) {
    if (list.length >= count) break;
    const q = makeQuizQuestion(g, t);
    if (!list.some((existing) => existing.q === q.q && existing.visualGeom === q.visualGeom)) {
      list.push(q);
    }
  }

  return shuffle(list);
}

export function initQuizSection({ onInspectGeometry, onNavigate }) {
  const qbox = document.getElementById("qbox");
  const countSelect = document.getElementById("quizCount");
  const scopeSelect = document.getElementById("quizScope");
  const restartBtn = document.getElementById("quizRestartTop");

  let questions = [];
  let qi = 0;
  let score = 0;
  let stats = {};

  function startQuiz() {
    const count = Number(countSelect?.value || 20);
    const scope = scopeSelect?.value || "all";
    questions = buildQuestionSet({ count, scope });
    qi = 0;
    score = 0;
    stats = {};
    renderQuestion();
  }

  function renderQuestion() {
    if (!qbox) return;

    if (qi >= questions.length) {
      const pct = Math.round((score / questions.length) * 100);
      const breakdownRows = Object.entries(stats)
        .map(
          ([cat, s]) =>
            `<tr><td>${cat}</td><td class="mono">${s.right} / ${s.total}</td><td class="mono">${Math.round(
              (s.right / s.total) * 100
            )}%</td></tr>`
        )
        .join("");

      qbox.innerHTML = `
        <div class="row" style="justify-content:space-between;margin:0 0 10px;">
          <div class="big">Score: ${score} / ${questions.length} (${pct}%)</div>
          <span class="tag">${pct >= 80 ? "Mastery achieved" : "Keep practicing"}</span>
        </div>
        <p>${
          pct >= 80
            ? "Excellent command of VSEPR shapes, lone-pair repulsion, and bond angles!"
            : "Good progress! Review lone-pair compression and equatorial vs. axial positions in the 3D Lab."
        }</p>
        <div class="tw" style="margin:14px 0;">
          <table>
            <thead><tr><th>Concept Category</th><th>Score</th><th>Accuracy</th></tr></thead>
            <tbody>${breakdownRows}</tbody>
          </table>
        </div>
        <div class="row">
          <button type="button" class="btn-primary" id="quizRestartEnd">Restart Quiz</button>
          <button type="button" id="quizOpenLab">Open 3D Lab to Review</button>
          <button type="button" id="quizOpenRef">Open Geometry Reference</button>
        </div>
      `;

      document.getElementById("quizRestartEnd").addEventListener("click", startQuiz);
      document.getElementById("quizOpenLab").addEventListener("click", () => onNavigate("lab"));
      document.getElementById("quizOpenRef").addEventListener("click", () => onNavigate("reference"));
      return;
    }

    const q = questions[qi];
    const progress = (qi / questions.length) * 100;

    const visualMarkup = q.visualGeom
      ? `<div class="quiz-visual">
          ${renderMoleculeSVG(q.visualGeom, {
            width: 300,
            height: 210,
            showLonePairs: false,
            showLabels: false,
            showAngles: false,
            angleModel: "observed",
            yaw: 0.58,
            pitch: 0.36
          })}
          <div class="row" style="margin:6px 0 0;">
            <button type="button" class="btn-sm btn-ghost" id="toggleHintBtn">Show AXE Hint</button>
            <span class="mu" id="hintText" style="display:none;font-size:13px;">${q.hint}</span>
          </div>
        </div>`
      : "";

    qbox.innerHTML = `
      <div class="row" style="justify-content:space-between;margin:0;">
        <span class="mu">Question ${qi + 1} of ${questions.length} · Score ${score}</span>
        <span class="tag">${q.category}</span>
      </div>
      <div class="bar"><i style="width:${progress}%"></i></div>
      <h3>${q.q}</h3>
      ${visualMarkup}
      <div id="quizOptions">
        ${q.options
          .map((opt, idx) => `<button type="button" class="opt" data-opt="${idx}">${opt}</button>`)
          .join("")}
      </div>
      <div id="fb" aria-live="polite"></div>
    `;

    const hintBtn = document.getElementById("toggleHintBtn");
    const hintText = document.getElementById("hintText");
    if (hintBtn && hintText) {
      hintBtn.addEventListener("click", () => {
        const visible = hintText.style.display !== "none";
        hintText.style.display = visible ? "none" : "inline";
        hintBtn.textContent = visible ? "Show AXE Hint" : "Hide Hint";
      });
    }

    const opts = qbox.querySelectorAll("[data-opt]");
    opts.forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = q.options[Number(btn.dataset.opt)];
        const isCorrect = chosen === q.correct;

        if (!stats[q.category]) stats[q.category] = { right: 0, total: 0 };
        stats[q.category].total += 1;
        if (isCorrect) {
          score += 1;
          stats[q.category].right += 1;
        }

        opts.forEach((b) => {
          b.disabled = true;
          if (q.options[Number(b.dataset.opt)] === q.correct) {
            b.classList.add("ok");
          }
        });
        if (!isCorrect) btn.classList.add("no");

        const fb = document.getElementById("fb");
        fb.innerHTML = `
          <div class="callout ${isCorrect ? "" : "warn"}" style="margin-top:12px;">
            <p><strong>${isCorrect ? "Correct!" : "Not quite."}</strong> ${q.explanation}</p>
            <div class="row" style="margin:8px 0 0;">
              <button type="button" class="btn-primary btn-sm" id="nx">${
                qi + 1 < questions.length ? "Next Question" : "See Final Score"
              }</button>
              <button type="button" class="btn-sm btn-ghost" id="inspectAnsBtn">Inspect in 3D</button>
            </div>
          </div>
        `;

        document.getElementById("nx").addEventListener("click", () => {
          qi += 1;
          renderQuestion();
        });
        document.getElementById("inspectAnsBtn").addEventListener("click", () => {
          onInspectGeometry(q.geomIndex);
        });
      });
    });
  }

  if (countSelect) countSelect.addEventListener("change", startQuiz);
  if (scopeSelect) scopeSelect.addEventListener("change", startQuiz);
  if (restartBtn) restartBtn.addEventListener("click", startQuiz);

  startQuiz();
}
