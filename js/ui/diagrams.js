import { getDomainVectors, getUniqueAnglePairs, project3D, add3, norm3, scale3 } from "../engine/geometryMath.js";
import { axe } from "../data/vseprData.js";

/**
 * Depth-sorted 3D-projected SVG figure of any VSEPR geometry.
 * Reused across the Reference cards, Practice Quiz visual prompts, and WebGL fallback.
 */
export function renderMoleculeSVG(
  geom,
  {
    width = 240,
    height = 160,
    showLonePairs = true,
    showLabels = false,
    showAngles = true,
    angleModel = "observed",
    yaw = 0.56,
    pitch = 0.34,
    interactiveHint = false
  } = {}
) {
  const cx = width / 2;
  const cy = height / 2;
  const scale = Math.min(width, height) * 0.33;

  const domains = getDomainVectors(geom, angleModel);
  const visible = domains
    .map((d, index) => ({ ...d, index }))
    .filter((d) => d.role === "bond" || showLonePairs);

  const items = [];

  // Central atom at origin
  items.push({ type: "center", z: 0, px: cx, py: cy, symbol: geom.centralSymbol });

  // Bonds & lone pairs
  for (const d of visible) {
    const p = project3D(d.dir, yaw, pitch);
    const tipDist = d.role === "bond" ? 1.0 : 0.72;
    const tx = cx + p.x * scale * tipDist;
    const ty = cy + p.y * scale * tipDist;

    if (d.role === "bond") {
      items.push({
        type: "bond",
        z: p.z * 0.45,
        x1: cx,
        y1: cy,
        x2: tx,
        y2: ty,
        bondOrder: geom.bondOrder || 1
      });
      items.push({
        type: "atom",
        z: p.z,
        px: tx,
        py: ty,
        symbol: geom.terminalSymbol
      });
    } else {
      const mx = cx + p.x * scale * 0.55;
      const my = cy + p.y * scale * 0.55;
      const angleDeg = (Math.atan2(ty - cy, tx - cx) * 180) / Math.PI;
      items.push({
        type: "lone",
        z: p.z * 0.8,
        mx,
        my,
        tx,
        ty,
        angleDeg,
        rx: scale * 0.34,
        ry: scale * 0.21
      });
    }
  }

  // Sort back-to-front by projected z
  items.sort((a, b) => a.z - b.z);

  const parts = [];
  const uid = `${geom.id}-${Math.round(Math.random() * 1e6)}`;

  parts.push(`<defs>
    <radialGradient id="c-${uid}" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#ffd089"/>
      <stop offset="55%" stop-color="#ff9f43"/>
      <stop offset="100%" stop-color="#b85a0a"/>
    </radialGradient>
    <radialGradient id="a-${uid}" cx="35%" cy="30%" r="70%">
      <stop offset="0%" stop-color="#b5f2ff"/>
      <stop offset="55%" stop-color="#4dd8ff"/>
      <stop offset="100%" stop-color="#0b6e99"/>
    </radialGradient>
    <radialGradient id="l-${uid}" cx="40%" cy="35%" r="70%">
      <stop offset="0%" stop-color="#d6bcff" stop-opacity="0.72"/>
      <stop offset="70%" stop-color="#a678ff" stop-opacity="0.46"/>
      <stop offset="100%" stop-color="#5d36b8" stop-opacity="0.22"/>
    </radialGradient>
  </defs>`);

  const centralRadius = Math.max(10, scale * 0.24);
  const atomRadius = Math.max(7, scale * 0.165);

  for (const it of items) {
    if (it.type === "bond") {
      if (it.bondOrder === 2) {
        const dx = it.x2 - it.x1;
        const dy = it.y2 - it.y1;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * 2.5;
        const ny = (dx / len) * 2.5;
        parts.push(
          `<line x1="${(it.x1 + nx).toFixed(1)}" y1="${(it.y1 + ny).toFixed(1)}" x2="${(it.x2 + nx).toFixed(1)}" y2="${(it.y2 + ny).toFixed(1)}" stroke="#c7d5ff" stroke-width="2.6" stroke-linecap="round"/>`,
          `<line x1="${(it.x1 - nx).toFixed(1)}" y1="${(it.y1 - ny).toFixed(1)}" x2="${(it.x2 - nx).toFixed(1)}" y2="${(it.y2 - ny).toFixed(1)}" stroke="#c7d5ff" stroke-width="2.6" stroke-linecap="round"/>`
        );
      } else {
        parts.push(
          `<line x1="${it.x1.toFixed(1)}" y1="${it.y1.toFixed(1)}" x2="${it.x2.toFixed(1)}" y2="${it.y2.toFixed(1)}" stroke="#cfd9ff" stroke-width="4" stroke-linecap="round"/>`
        );
      }
    } else if (it.type === "lone") {
      parts.push(
        `<g transform="translate(${it.mx.toFixed(1)},${it.my.toFixed(1)}) rotate(${it.angleDeg.toFixed(1)})">
          <ellipse cx="0" cy="0" rx="${it.rx.toFixed(1)}" ry="${it.ry.toFixed(1)}" fill="url(#l-${uid})" stroke="#c4a6ff" stroke-width="1.2" stroke-dasharray="3 2"/>
          <circle cx="${(it.rx * 0.28).toFixed(1)}" cy="-3.5" r="2.2" fill="#f3e8ff"/>
          <circle cx="${(it.rx * 0.28).toFixed(1)}" cy="3.5" r="2.2" fill="#f3e8ff"/>
        </g>`
      );
    } else if (it.type === "center") {
      parts.push(
        `<circle cx="${it.px.toFixed(1)}" cy="${it.py.toFixed(1)}" r="${centralRadius.toFixed(1)}" fill="url(#c-${uid})" stroke="#ffe1b0" stroke-width="1"/>`
      );
      if (showLabels) {
        parts.push(
          `<text x="${it.px.toFixed(1)}" y="${(it.py + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="700" fill="#1b1205">${it.symbol}</text>`
        );
      }
    } else if (it.type === "atom") {
      parts.push(
        `<circle cx="${it.px.toFixed(1)}" cy="${it.py.toFixed(1)}" r="${atomRadius.toFixed(1)}" fill="url(#a-${uid})" stroke="#d9f7ff" stroke-width="0.9"/>`
      );
      if (showLabels) {
        parts.push(
          `<text x="${it.px.toFixed(1)}" y="${(it.py + 3.5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#041926">${it.symbol}</text>`
        );
      }
    }
  }

  // Angle arc overlay (for 2+ visible bonded atoms)
  if (showAngles) {
    const bondIndices = visible.filter((d) => d.role === "bond").map((d) => d.index);
    const pairs = getUniqueAnglePairs(domains, bondIndices, 2);
    for (const pair of pairs) {
      if (pair.deg > 179) {
        const p = project3D([0, 0.35, 0.2], yaw, pitch);
        parts.push(
          `<text x="${(cx + p.x * scale * 0.4).toFixed(1)}" y="${(cy - 16).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffd54a">${pair.labelText}</text>`
        );
      } else {
        const steps = 8;
        const pts = [];
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const interp = norm3(
            pair.d1[0] * (1 - t) + pair.d2[0] * t,
            pair.d1[1] * (1 - t) + pair.d2[1] * t,
            pair.d1[2] * (1 - t) + pair.d2[2] * t
          );
          const p = project3D(interp, yaw, pitch);
          pts.push(`${(cx + p.x * scale * 0.44).toFixed(1)},${(cy + p.y * scale * 0.44).toFixed(1)}`);
        }
        const mid = norm3(...add3(pair.d1, pair.d2));
        const pm = project3D(scale3(mid, 0.64), yaw, pitch);
        parts.push(
          `<polyline points="${pts.join(" ")}" fill="none" stroke="#ffd54a" stroke-width="1.6" stroke-linecap="round"/>`,
          `<text x="${(cx + pm.x * scale).toFixed(1)}" y="${(cy + pm.y * scale + 3).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#ffd54a">${pair.labelText}</text>`
        );
      }
    }
  }

  const label = `${geom.molecularGeometry} (${axe(geom.bonding, geom.lone)}, ${geom.example})`;
  const cls = interactiveHint ? 'class="fallback-svg"' : "";
  return `<svg ${cls} viewBox="0 0 ${width} ${height}" role="img" aria-label="${label}">${parts.join("")}</svg>`;
}

/**
 * Hero diagram: 4-domain progression from CH4 -> NH3 -> H2O showing lone-pair compression.
 */
export function renderHeroProgressionDiagram() {
  return `<svg viewBox="0 0 460 175" role="img" aria-label="Comparison of CH4 109.5 degrees, NH3 107 degrees, and H2O 104.5 degrees">
    <rect x="4" y="4" width="452" height="167" rx="12" fill="rgba(11,16,32,0.45)" stroke="#2c3d70"/>
    <!-- CH4 -->
    <g transform="translate(80,76)">
      <line x1="0" y1="0" x2="0" y2="-38" stroke="#cfd9ff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="0" y1="0" x2="-34" y2="24" stroke="#cfd9ff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="0" y1="0" x2="34" y2="24" stroke="#cfd9ff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="0" y1="0" x2="18" y2="33" stroke="#98a8db" stroke-width="2.5" stroke-dasharray="3 2"/>
      <circle cx="0" cy="0" r="11" fill="#ff9f43"/><text x="0" y="3.5" text-anchor="middle" font-size="9" font-weight="700" fill="#1a1004">C</text>
      <circle cx="0" cy="-40" r="7.5" fill="#4dd8ff"/>
      <circle cx="-35" cy="25" r="7.5" fill="#4dd8ff"/>
      <circle cx="35" cy="25" r="7.5" fill="#4dd8ff"/>
      <circle cx="19" cy="34" r="6.5" fill="#3bb6db"/>
      <path d="M -13 9 Q 0 19 13 9" fill="none" stroke="#ffd54a" stroke-width="1.6"/>
      <text x="0" y="57" text-anchor="middle" font-size="11" font-weight="700" fill="#ffd54a">109.5°</text>
      <text x="0" y="74" text-anchor="middle" font-size="11.5" font-weight="700" fill="#e8eeff">CH₄ (AX₄)</text>
      <text x="0" y="88" text-anchor="middle" font-size="10" fill="#9aa8d6">0 lone pairs</text>
    </g>
    <!-- Arrow 1 -->
    <text x="155" y="78" text-anchor="middle" font-size="18" fill="#4dd8ff">→</text>
    <!-- NH3 -->
    <g transform="translate(230,76)">
      <ellipse cx="0" cy="-27" rx="12" ry="18" fill="rgba(166,120,255,0.45)" stroke="#c4a6ff" stroke-dasharray="3 2"/>
      <circle cx="-3.5" cy="-31" r="2" fill="#f3e8ff"/><circle cx="3.5" cy="-31" r="2" fill="#f3e8ff"/>
      <line x1="0" y1="0" x2="-31" y2="25" stroke="#cfd9ff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="0" y1="0" x2="31" y2="25" stroke="#cfd9ff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="0" y1="0" x2="12" y2="34" stroke="#98a8db" stroke-width="2.5" stroke-dasharray="3 2"/>
      <circle cx="0" cy="0" r="11" fill="#ff9f43"/><text x="0" y="3.5" text-anchor="middle" font-size="9" font-weight="700" fill="#1a1004">N</text>
      <circle cx="-32" cy="26" r="7.5" fill="#4dd8ff"/>
      <circle cx="32" cy="26" r="7.5" fill="#4dd8ff"/>
      <circle cx="13" cy="35" r="6.5" fill="#3bb6db"/>
      <path d="M -11 10 Q 0 18 11 10" fill="none" stroke="#ffd54a" stroke-width="1.6"/>
      <text x="0" y="57" text-anchor="middle" font-size="11" font-weight="700" fill="#ffd54a">≈107°</text>
      <text x="0" y="74" text-anchor="middle" font-size="11.5" font-weight="700" fill="#e8eeff">NH₃ (AX₃E)</text>
      <text x="0" y="88" text-anchor="middle" font-size="10" fill="#a678ff">1 lone pair</text>
    </g>
    <!-- Arrow 2 -->
    <text x="305" y="78" text-anchor="middle" font-size="18" fill="#4dd8ff">→</text>
    <!-- H2O -->
    <g transform="translate(380,76)">
      <ellipse cx="-14" cy="-24" rx="11" ry="16" transform="rotate(-24 -14 -24)" fill="rgba(166,120,255,0.45)" stroke="#c4a6ff" stroke-dasharray="3 2"/>
      <ellipse cx="14" cy="-24" rx="11" ry="16" transform="rotate(24 14 -24)" fill="rgba(166,120,255,0.45)" stroke="#c4a6ff" stroke-dasharray="3 2"/>
      <line x1="0" y1="0" x2="-27" y2="28" stroke="#cfd9ff" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="0" y1="0" x2="27" y2="28" stroke="#cfd9ff" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="0" cy="0" r="11" fill="#ff9f43"/><text x="0" y="3.5" text-anchor="middle" font-size="9" font-weight="700" fill="#1a1004">O</text>
      <circle cx="-28" cy="29" r="7.5" fill="#4dd8ff"/>
      <circle cx="28" cy="29" r="7.5" fill="#4dd8ff"/>
      <path d="M -9 11 Q 0 18 9 11" fill="none" stroke="#ffd54a" stroke-width="1.6"/>
      <text x="0" y="57" text-anchor="middle" font-size="11" font-weight="700" fill="#ffd54a">≈104.5°</text>
      <text x="0" y="74" text-anchor="middle" font-size="11.5" font-weight="700" fill="#e8eeff">H₂O (AX₂E₂)</text>
      <text x="0" y="88" text-anchor="middle" font-size="10" fill="#a678ff">2 lone pairs</text>
    </g>
  </svg>`;
}

/**
 * Diagram illustrating why LP-LP > LP-BP > BP-BP repulsion strength.
 */
export function renderRepulsionHierarchyDiagram() {
  return `<svg viewBox="0 0 460 155" role="img" aria-label="Electron-pair repulsion hierarchy: lone pair clouds spread wider than shared bonding pairs">
    <g transform="translate(115,75)">
      <path d="M 0,0 C -26,-18 -34,-52 0,-56 C 34,-52 26,-18 0,0 Z" fill="rgba(166,120,255,0.38)" stroke="#c4a6ff" stroke-width="1.5"/>
      <circle cx="-5" cy="-35" r="2.6" fill="#f3e8ff"/><circle cx="5" cy="-35" r="2.6" fill="#f3e8ff"/>
      <circle cx="0" cy="4" r="12" fill="#ff9f43"/><text x="0" y="8" text-anchor="middle" font-size="9" font-weight="700" fill="#1b1205">A</text>
      <text x="0" y="32" text-anchor="middle" font-size="11.5" font-weight="700" fill="#c4a6ff">Lone Pair (E)</text>
      <text x="0" y="48" text-anchor="middle" font-size="10" fill="#9aa8d6">Pulled by 1 nucleus → wide cloud</text>
    </g>
    <text x="230" y="68" text-anchor="middle" font-size="15" font-weight="700" fill="#ffd54a">&gt;</text>
    <g transform="translate(345,75)">
      <path d="M 0,0 C -11,-16 -11,-42 0,-56 C 11,-42 11,-16 0,0 Z" fill="rgba(77,216,255,0.28)" stroke="#4dd8ff" stroke-width="1.5"/>
      <circle cx="0" cy="4" r="12" fill="#ff9f43"/><text x="0" y="8" text-anchor="middle" font-size="9" font-weight="700" fill="#1b1205">A</text>
      <circle cx="0" cy="-56" r="10" fill="#4dd8ff"/><text x="0" y="-52" text-anchor="middle" font-size="9" font-weight="700" fill="#041926">X</text>
      <text x="0" y="32" text-anchor="middle" font-size="11.5" font-weight="700" fill="#4dd8ff">Bonding Pair (X)</text>
      <text x="0" y="48" text-anchor="middle" font-size="10" fill="#9aa8d6">Shared by 2 nuclei → narrower</text>
    </g>
  </svg>`;
}

/**
 * Diagram illustrating that single, double, and triple bonds each count as 1 bonding domain.
 */
export function renderMultipleBondDiagram() {
  return `<svg viewBox="0 0 460 135" role="img" aria-label="Single, double, and triple bonds each count as 1 electron domain">
    <g transform="translate(76,58)">
      <line x1="-22" y1="0" x2="22" y2="0" stroke="#cfd9ff" stroke-width="4"/>
      <circle cx="-26" cy="0" r="9" fill="#ff9f43"/><text x="-26" y="3.5" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1b1205">C</text>
      <circle cx="26" cy="0" r="8" fill="#4dd8ff"/><text x="26" y="3" text-anchor="middle" font-size="8.5" font-weight="700" fill="#041926">H</text>
      <text x="0" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#e8eeff">Single bond</text>
      <text x="0" y="45" text-anchor="middle" font-size="10.5" font-weight="700" fill="#4dd8ff">= 1 domain</text>
    </g>
    <g transform="translate(230,58)">
      <line x1="-22" y1="-3" x2="22" y2="-3" stroke="#cfd9ff" stroke-width="2.5"/>
      <line x1="-22" y1="3" x2="22" y2="3" stroke="#cfd9ff" stroke-width="2.5"/>
      <circle cx="-26" cy="0" r="9" fill="#ff9f43"/><text x="-26" y="3.5" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1b1205">C</text>
      <circle cx="26" cy="0" r="8" fill="#4dd8ff"/><text x="26" y="3" text-anchor="middle" font-size="8.5" font-weight="700" fill="#041926">O</text>
      <text x="0" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#e8eeff">Double bond (CO₂)</text>
      <text x="0" y="45" text-anchor="middle" font-size="10.5" font-weight="700" fill="#4dd8ff">= 1 domain</text>
    </g>
    <g transform="translate(384,58)">
      <line x1="-22" y1="-5" x2="22" y2="-5" stroke="#cfd9ff" stroke-width="2"/>
      <line x1="-22" y1="0" x2="22" y2="0" stroke="#cfd9ff" stroke-width="2"/>
      <line x1="-22" y1="5" x2="22" y2="5" stroke="#cfd9ff" stroke-width="2"/>
      <circle cx="-26" cy="0" r="9" fill="#ff9f43"/><text x="-26" y="3.5" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1b1205">C</text>
      <circle cx="26" cy="0" r="8" fill="#4dd8ff"/><text x="26" y="3" text-anchor="middle" font-size="8.5" font-weight="700" fill="#041926">N</text>
      <text x="0" y="30" text-anchor="middle" font-size="11" font-weight="700" fill="#e8eeff">Triple bond (HCN)</text>
      <text x="0" y="45" text-anchor="middle" font-size="10.5" font-weight="700" fill="#4dd8ff">= 1 domain</text>
    </g>
  </svg>`;
}

/**
 * Diagram showing equatorial vs axial lone pair placement in SF4 (5 electron domains).
 */
export function renderEquatorialPreferenceDiagram() {
  return `<svg viewBox="0 0 460 170" role="img" aria-label="In SF4, equatorial lone pair placement yields only two 90 degree repulsions versus three if axial">
    <g transform="translate(120,76)">
      <line x1="0" y1="0" x2="0" y2="-42" stroke="#cfd9ff" stroke-width="3.2"/>
      <line x1="0" y1="0" x2="0" y2="42" stroke="#cfd9ff" stroke-width="3.2"/>
      <line x1="0" y1="0" x2="-34" y2="-13" stroke="#cfd9ff" stroke-width="3.2"/>
      <line x1="0" y1="0" x2="-34" y2="13" stroke="#cfd9ff" stroke-width="3.2"/>
      <ellipse cx="26" cy="0" rx="20" ry="13" fill="rgba(166,120,255,0.48)" stroke="#c4a6ff" stroke-dasharray="3 2"/>
      <circle cx="0" cy="0" r="10" fill="#ff9f43"/><text x="0" y="3.5" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1b1205">S</text>
      <circle cx="0" cy="-42" r="7" fill="#4dd8ff"/>
      <circle cx="0" cy="42" r="7" fill="#4dd8ff"/>
      <circle cx="-35" cy="-13" r="7" fill="#4dd8ff"/>
      <circle cx="-35" cy="13" r="7" fill="#4dd8ff"/>
      <text x="0" y="66" text-anchor="middle" font-size="11.5" font-weight="700" fill="#2bd48f">Equatorial LP (Seesaw)</text>
      <text x="0" y="81" text-anchor="middle" font-size="10" fill="#9aa8d6">Only two 90° repulsions ✓</text>
    </g>
    <g transform="translate(340,76)">
      <ellipse cx="0" cy="-26" rx="13" ry="20" fill="rgba(255,107,125,0.32)" stroke="#ff6b7d" stroke-dasharray="3 2"/>
      <line x1="0" y1="0" x2="0" y2="42" stroke="#cfd9ff" stroke-width="3.2"/>
      <line x1="0" y1="0" x2="-36" y2="0" stroke="#cfd9ff" stroke-width="3.2"/>
      <line x1="0" y1="0" x2="32" y2="14" stroke="#cfd9ff" stroke-width="3.2"/>
      <line x1="0" y1="0" x2="18" y2="-12" stroke="#98a8db" stroke-width="2.4" stroke-dasharray="3 2"/>
      <circle cx="0" cy="0" r="10" fill="#ff9f43"/><text x="0" y="3.5" text-anchor="middle" font-size="8.5" font-weight="700" fill="#1b1205">S</text>
      <circle cx="0" cy="42" r="7" fill="#4dd8ff"/>
      <circle cx="-36" cy="0" r="7" fill="#4dd8ff"/>
      <circle cx="32" cy="14" r="7" fill="#4dd8ff"/>
      <circle cx="19" cy="-12" r="6" fill="#3bb6db"/>
      <text x="0" y="66" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ff6b7d">Axial LP (Disfavored)</text>
      <text x="0" y="81" text-anchor="middle" font-size="10" fill="#9aa8d6">Three 90° repulsions ✗</text>
    </g>
  </svg>`;
}
