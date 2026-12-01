import { initTheoryAndHome } from "./ui/theorySection.js";
import { initGeometrySection } from "./ui/geometrySection.js";
import { initLabSection } from "./ui/labSection.js";
import { initReferenceAndGlossary } from "./ui/referenceSection.js";
import { initQuizSection } from "./ui/quizSection.js";

const VALID_SECTIONS = new Set([
  "home",
  "theory",
  "geometry",
  "lab",
  "reference",
  "practice",
  "glossary"
]);

function initThemeToggle() {
  const btn = document.getElementById("themeToggle");
  const root = document.documentElement;
  const label = btn?.querySelector(".theme-label");
  const icon = btn?.querySelector(".theme-icon");

  const applyTheme = (theme) => {
    if (theme === "light") {
      root.setAttribute("data-theme", "light");
      if (label) label.textContent = "Light Lab";
      if (icon) icon.textContent = "☀";
      btn?.setAttribute("aria-pressed", "true");
    } else {
      root.removeAttribute("data-theme");
      if (label) label.textContent = "Dark Lab";
      if (icon) icon.textContent = "☾";
      btn?.setAttribute("aria-pressed", "false");
    }
  };

  let saved = "dark";
  try {
    saved = localStorage.getItem("vsepr-theme") || "dark";
  } catch (_ignored) {}
  applyTheme(saved);

  btn?.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    applyTheme(next);
    try {
      localStorage.setItem("vsepr-theme", next);
    } catch (_ignored) {}
  });
}

function bootstrap() {
  initThemeToggle();

  const labApi = initLabSection();
  let theoryApi = null;

  function navigate(sectionId, options = {}) {
    const target = VALID_SECTIONS.has(sectionId) ? sectionId : "home";

    document.querySelectorAll(".lab-section").forEach((sec) => {
      sec.classList.toggle("on", sec.id === target);
    });

    document.querySelectorAll(".nav-btn[data-t]").forEach((btn) => {
      const isCurrent = btn.dataset.t === target;
      btn.classList.toggle("on", isCurrent);
      if (isCurrent) {
        btn.setAttribute("aria-current", "page");
        const navTabs = btn.parentElement;
        if (navTabs && navTabs.scrollWidth > navTabs.clientWidth) {
          const left = btn.offsetLeft - navTabs.clientWidth / 2 + btn.offsetWidth / 2;
          navTabs.scrollTo({ left: Math.max(0, left), behavior: "auto" });
        }
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    labApi.setActive(target === "lab");

    if (!options.skipHash) {
      const desiredHash = `#${target}`;
      if (window.location.hash !== desiredHash) {
        history.replaceState(null, "", desiredHash);
      }
    }

    if (target === "theory" && options.expandHyb && theoryApi) {
      theoryApi.expandHyb(options.expandHyb);
    }

    if (!options.preserveScroll) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }

  function inspectGeometry(index) {
    labApi.inspectIndex(index);
    navigate("lab");
  }

  theoryApi = initTheoryAndHome({
    onNavigate: navigate,
    onInspectGeometry: inspectGeometry
  });

  initGeometrySection({ onInspectGeometry: inspectGeometry });
  initReferenceAndGlossary({ onInspectGeometry: inspectGeometry });
  initQuizSection({ onInspectGeometry: inspectGeometry, onNavigate: navigate });

  // Wire top navigation and inline jump buttons
  document.querySelectorAll(".nav-btn[data-t]").forEach((btn) => {
    btn.addEventListener("click", () => navigate(btn.dataset.t));
  });

  document.querySelectorAll("[data-go]").forEach((el) => {
    el.addEventListener("click", () => navigate(el.dataset.go));
  });

  window.addEventListener("resize", () => {
    const activeBtn = document.querySelector(".nav-btn.on");
    const navTabs = activeBtn?.parentElement;
    if (activeBtn && navTabs && navTabs.scrollWidth > navTabs.clientWidth) {
      const left = activeBtn.offsetLeft - navTabs.clientWidth / 2 + activeBtn.offsetWidth / 2;
      navTabs.scrollTo({ left: Math.max(0, left), behavior: "auto" });
    }
  });

  window.addEventListener("hashchange", () => {
    const raw = window.location.hash.replace(/^#/, "").trim();
    if (VALID_SECTIONS.has(raw)) {
      navigate(raw, { skipHash: true });
    }
  });

  const initialHash = window.location.hash.replace(/^#/, "").trim();
  navigate(VALID_SECTIONS.has(initialHash) ? initialHash : "home", {
    skipHash: true,
    preserveScroll: true
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap);
} else {
  bootstrap();
}
