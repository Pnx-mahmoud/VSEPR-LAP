# VSEPR Lab: Interactive Molecular Geometry & Hybridization Website

An interactive, scientifically accurate high-school and introductory chemistry learning platform built around Valence Shell Electron Pair Repulsion (VSEPR) theory, 3D molecular visualization, hybridization exploration, and formative assessment.

This project transforms and expands the original single-file artifact (`VSEPR Lab_ Molecular Geometry & Hybridization.html`, preserved untouched as a backup) into a modular, responsive, accessible static web application deployable completely free on **GitHub Pages**.

---

## Features & Preserved Functionality

- **Home & Learning Objectives**: Clear VSEPR introduction, why molecular shape controls polarity and properties, learning objectives, and interactive overview cards for `sp`, `sp²`, `sp³`, `sp³d`, and `sp³d²`.
- **Understanding VSEPR Theory & Hybridization Explorer**:
  - Visual SVG diagrams explaining `LP–LP > LP–BP > BP–BP` repulsion hierarchy and why single, double, and triple bonds each count as 1 bonding domain (`X`).
  - Expandable hybridization cards (`sp` through `sp³d²`) with orbital mixing details, lone-pair explanations, 3D launch buttons, inline **Knowledge Check** mini-quizzes, and a modern quantum-chemistry note on hypervalent `sp³d`/`sp³d²` labels.
- **Electron Geometry vs. Molecular Geometry + AXE Calculator**:
  - Side-by-side comparison and diagrams (`CH₄ → NH₃ → H₂O` lone-pair compression and `SF₄` equatorial lone-pair preference).
  - Interactive **AXE Calculator** (`X`, `E`, presets, instant validation, and 3D launch) plus filterable **Molecular Shapes** cards across all 13 geometries.
- **Interactive 3D VSEPR Laboratory (Three.js + SVG Fallback)**:
  - All 13 configurations (`AX₂` through `AX₄E₂`), dropdown selector, direct `X` / `E` steppers, **Electron Geometry vs. Molecular Geometry** toggle, **Show lone pairs** toggle, **Observed (compressed) vs. Idealized bond angles** toggle, optional double-bond display (`CO₂`, `SO₂`), labels toggle, camera reset, zoom `+/-`, auto-rotate, fullscreen, touch pinch/drag, and keyboard rotation/zoom (`Arrow keys`, `+`/`-`, `R`, `Space`).
  - Teardrop lone-pair orbital clouds with paired electron dots and high-DPI angle/axial/equatorial labels.
- **Molecular Geometry Reference & Comparison Table**:
  - Domain-filterable visual reference cards for all 13 VSEPR shapes + searchable, filterable, clickable comparison table.
- **Practice & Assessment Quiz**:
  - Preserves the randomized 20-question assessment covering all 6 question types (hybridization, molecular geometry, AXE notation, lone-pair count, bond angles, and visual shape identification with lone pairs hidden), plus quick 8-question drill, topic filters, optional AXE hints, and per-category score breakdown.
- **Scientific Reference & Glossary**:
  - 5-step VSEPR prediction workflow, worked examples (`H₂O` and `SF₄`), and key chemistry definitions.
- **Dark Lab & Light Lab Themes**: Classroom-friendly theme toggle for dark study environments or bright projectors.

---

## Project Structure

```text
.
├── VSEPR Lab_ Molecular Geometry & Hybridization.html  # Preserved original artifact backup
├── index.html                                          # Main static entry page
├── assets/
│   ├── icons/favicon.svg                               # Custom geometric SVG icon
│   └── vendor/three-bundle.min.js                      # Self-contained Three.js ESM bundle
├── css/
│   ├── tokens.css                                      # Color & typography tokens (Dark/Light)
│   ├── style.css                                       # Core layout & component styling
│   └── responsive.css                                  # Mobile, tablet, reduced-motion, print rules
├── js/
│   ├── data/vseprData.js                               # 13 VSEPR geometries, 5 hybridizations, glossary
│   ├── engine/
│   │   ├── geometryMath.js                             # 3D ideal & observed vectors, angles, projection
│   │   └── moleculeRenderer.js                         # Three.js WebGL renderer + SVG fallback
│   ├── ui/
│   │   ├── diagrams.js                                 # Scientific SVG diagrams & molecule illustrations
│   │   ├── theorySection.js                            # Home + VSEPR theory + hybridization explorer
│   │   ├── geometrySection.js                          # Electron vs molecular + AXE calculator + shape cards
│   │   ├── labSection.js                               # 3D Laboratory controls & state sync
│   │   ├── referenceSection.js                         # Geometry atlas, comparison table, glossary
│   │   └── quizSection.js                              # Interactive practice quiz & diagnostics
│   └── main.js                                         # Hash routing, theme toggle, initialization
├── scripts/
│   ├── bundle-three.mjs                                # Regenerates tree-shaken Three.js vendor bundle
│   ├── test.mjs                                        # Automated unit & scientific accuracy tests
│   ├── build.mjs                                       # Builds dist/ & verifies relative GitHub Pages paths
│   └── preview.mjs                                     # Local HTTP preview server (supports subpath testing)
├── .github/workflows/deploy.yml                        # Automatic GitHub Pages deployment workflow
└── package.json
```

---

## Local Development & Verification

1. **Install development dependencies** (only needed for running automated tests or regenerating the Three.js bundle; the built site requires zero runtime server):
   ```bash
   npm install
   ```
2. **Run scientific & functional unit tests**:
   ```bash
   npm test
   ```
3. **Build & verify the static production bundle (`dist/`)**:
   ```bash
   npm run build
   ```
4. **Preview locally** (including testing under a simulated repository subpath like `/VSEPR-Lab/`):
   ```bash
   npm run preview
   # Or test repository subpath behavior on Windows PowerShell:
   $env:SUBPATH="VSEPR-Lab"; npm run preview
   ```
   Alternatively, because all runtime paths are strictly relative, any static server (such as `python -m http.server 8000`) works directly from the repository root or `dist/`.

---

## Free GitHub Pages Deployment Instructions

You can host this website completely for free at `https://USERNAME.github.io/REPOSITORY/`:

1. **Create a public GitHub repository** (for example, `vsepr-lab`) and push all project files to the `main` branch (including `.github/workflows/deploy.yml`).
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions** (instead of "Deploy from a branch").
4. Push any commit to `main` (or manually trigger **Actions → Deploy VSEPR Lab to GitHub Pages → Run workflow**).
5. The workflow automatically:
   - Installs dependencies (`npm ci`)
   - Runs the test suite (`npm test`)
   - Generates and validates the static `dist/` output (`npm run build`)
   - Uploads and deploys `dist/` directly to GitHub Pages.
6. Once the workflow finishes, your live website will be available at:
   `https://USERNAME.github.io/REPOSITORY/`
