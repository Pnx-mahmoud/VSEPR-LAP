import { GEOMETRIES, HYBRIDIZATIONS, axe, shapesOf } from "../data/vseprData.js";
import {
  renderHeroProgressionDiagram,
  renderMultipleBondDiagram,
  renderRepulsionHierarchyDiagram
} from "./diagrams.js";

export function initTheoryAndHome({ onNavigate, onInspectGeometry }) {
  // Home Hero visual
  const heroBox = document.getElementById("homeHeroDiagram");
  if (heroBox) {
    heroBox.innerHTML =
      renderHeroProgressionDiagram() +
      '<p class="diagram-caption">Adding lone pairs keeps the 4-domain tetrahedral electron geometry, while shrinking the observable bond angle from 109.5° to ≈104.5°.</p>';
  }

  // Home 5-hybridization overview cards (preserved from original artifact)
  const homeCards = document.getElementById("homeCards");
  if (homeCards) {
    homeCards.innerHTML = Object.values(HYBRIDIZATIONS)
      .map((h) => {
        const shapeNames = shapesOf(h.key)
          .map((s) => s.molecularGeometry)
          .join(", ");
        return `<button type="button" class="card interactive" data-hyb-jump="${h.key}" style="text-align:left;align-items:flex-start;flex-direction:column;">
          <div class="big">${h.key}</div>
          <span class="tag">${h.dom} domains</span>
          <strong>${h.eg}</strong>
          <span class="mu" style="font-size:13.5px;">${shapeNames}</span>
        </button>`;
      })
      .join("");

    homeCards.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hyb-jump]");
      if (!btn) return;
      onNavigate("theory", { expandHyb: btn.dataset.hybJump });
    });
  }

  // Theory visual diagrams
  const repBox = document.getElementById("repulsionDiagram");
  if (repBox) {
    repBox.innerHTML =
      renderRepulsionHierarchyDiagram() +
      '<p class="diagram-caption">Lone pairs are attracted to only one nucleus, creating wider electron clouds that repel more strongly: LP–LP &gt; LP–BP &gt; BP–BP.</p>';
  }

  const multBox = document.getElementById("multipleBondDiagram");
  if (multBox) {
    multBox.innerHTML =
      renderMultipleBondDiagram() +
      '<p class="diagram-caption">In VSEPR counting, a single, double, or triple covalent bond all occupy one direction around the central atom and count as <strong>1 bonding domain (X)</strong>.</p>';
  }

  // Hybridization Explorer & Learning Mode (preserved + keyboard accessible)
  const hybCards = document.getElementById("hybCards");
  if (hybCards) {
    hybCards.innerHTML = Object.values(HYBRIDIZATIONS)
      .map((h, idx) => {
        const related = shapesOf(h.key);
        const shapeBtns = related
          .map((s) => {
            const gIdx = GEOMETRIES.indexOf(s);
            return `<button type="button" class="btn-sm" data-view-idx="${gIdx}">${axe(s.bonding, s.lone)} ${s.molecularGeometry}</button>`;
          })
          .join("");

        const quizBtns = [2, 3, 4, 5, 6]
          .map(
            (n) =>
              `<button type="button" class="btn-sm" data-kcheck="${idx}" data-guess="${n}" data-ans="${h.dom}">${n}</button>`
          )
          .join("");

        return `<article class="card interactive" id="hc-${h.key}" data-hyb-card="${h.key}">
          <div class="hyb-card-head">
            <div>
              <div class="big">${h.key}</div>
              <span class="tag">${h.dom} domains</span>
              <span class="tag">${h.dom} hybrid orbitals</span>
              <span class="tag gold">${h.ang}</span>
            </div>
            <button type="button" class="expand-hint" aria-expanded="false" aria-controls="det-${idx}" data-hyb-toggle="${h.key}">Explore</button>
          </div>
          <div style="margin-top:6px;"><strong>${h.eg}</strong> electron geometry</div>
          <div class="det" id="det-${idx}">
            <p><strong>Orbitals mixed:</strong> ${h.mix} &rarr; ${h.dom} ${h.key} orbitals.</p>
            <p>${h.how}</p>
            <p><strong>Lone pairs:</strong> every lone pair occupies one domain/orbital. The electron geometry stays ${h.eg.toLowerCase()}, while the molecular geometry describes only the bonded atoms.</p>
            <p><strong>Molecular shapes (click to inspect in 3D):</strong></p>
            <div class="hyb-shape-btns">${shapeBtns}</div>
            <p><strong>Knowledge check:</strong> how many hybrid orbitals form in ${h.key}?</p>
            <div class="kcheck-btns">${quizBtns}</div>
            <p class="mu kcheck-fb" aria-live="polite"></p>
          </div>
        </article>`;
      })
      .join("");

    const toggleCard = (card, forceOpen) => {
      const open = forceOpen !== undefined ? forceOpen : !card.classList.contains("open");
      card.classList.toggle("open", open);
      const toggleBtn = card.querySelector("[data-hyb-toggle]");
      if (toggleBtn) {
        toggleBtn.setAttribute("aria-expanded", String(open));
        toggleBtn.textContent = open ? "Hide" : "Explore";
      }
    };

    hybCards.addEventListener("click", (e) => {
      const viewBtn = e.target.closest("[data-view-idx]");
      if (viewBtn) {
        e.stopPropagation();
        onInspectGeometry(Number(viewBtn.dataset.viewIdx));
        return;
      }

      const kBtn = e.target.closest("[data-kcheck]");
      if (kBtn) {
        e.stopPropagation();
        const group = kBtn.parentElement;
        const fb = group.nextElementSibling;
        const guess = Number(kBtn.dataset.guess);
        const ans = Number(kBtn.dataset.ans);
        group.querySelectorAll("button").forEach((b) => b.classList.remove("ok", "no"));
        if (guess === ans) {
          kBtn.classList.add("ok");
          fb.textContent = "Correct! Number of hybrid orbitals equals total electron domains.";
        } else {
          kBtn.classList.add("no");
          fb.textContent = "Not quite. Count the mixed orbitals (for example, 1 s + 3 p = 4 orbitals).";
        }
        return;
      }

      if (e.target.closest(".det")) return;

      const card = e.target.closest("[data-hyb-card]");
      if (card) toggleCard(card);
    });

    return {
      expandHyb(hybKey) {
        const target = document.getElementById(`hc-${hybKey}`);
        if (target) {
          toggleCard(target, true);
          target.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }
    };
  }

  return { expandHyb() {} };
}
