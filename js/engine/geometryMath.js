const DEG = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Normalize a [x, y, z] vector.
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @returns {[number, number, number]}
 */
export function norm3(x, y, z) {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

export function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function add3(a, b) {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function scale3(v, s) {
  return [v[0] * s, v[1] * s, v[2] * s];
}

export function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

/**
 * Idealized VSEPR unit directions for steric numbers 2..6.
 * Lone pairs occupy positions from the END of each array:
 * - For SN=5: 2 axial directions first (index 0, 1), then 3 equatorial directions (index 2, 3, 4),
 *   so lone pairs always fill equatorial positions first.
 * - For SN=6: 4 equatorial/planar directions first, then 2 opposite axial directions (±y),
 *   so a second lone pair always sits 180° opposite the first.
 */
export const IDEAL_DIRECTIONS = {
  2: [norm3(1, 0, 0), norm3(-1, 0, 0)],
  3: [0, 1, 2].map((i) => norm3(Math.cos((i * 2 * Math.PI) / 3), 0, Math.sin((i * 2 * Math.PI) / 3))),
  4: [norm3(1, 1, 1), norm3(1, -1, -1), norm3(-1, 1, -1), norm3(-1, -1, 1)],
  5: [
    norm3(0, 1, 0),
    norm3(0, -1, 0),
    ...[0, 1, 2].map((i) => norm3(Math.cos((i * 2 * Math.PI) / 3), 0, Math.sin((i * 2 * Math.PI) / 3)))
  ],
  6: [
    norm3(1, 0, 0),
    norm3(-1, 0, 0),
    norm3(0, 0, 1),
    norm3(0, 0, -1),
    norm3(0, 1, 0),
    norm3(0, -1, 0)
  ]
};

/**
 * Return domain descriptors [{ dir: [x,y,z], role: 'bond'|'lone', site: 'axial'|'equatorial'|null }]
 * for a geometry under either 'ideal' or 'observed' angle compression.
 *
 * @param {object} geom - Entry from GEOMETRIES
 * @param {'ideal'|'observed'} angleModel
 */
export function getDomainVectors(geom, angleModel = "observed") {
  const { id, bonding, lone, stericNumber } = geom;

  if (angleModel === "ideal") {
    const dirs = IDEAL_DIRECTIONS[stericNumber];
    return dirs.map((dir, i) => ({
      dir,
      role: i < bonding ? "bond" : "lone",
      site: stericNumber === 5 ? (i < 2 ? "axial" : "equatorial") : null
    }));
  }

  // Scientifically accurate observed (lone-pair compressed) geometries
  if (id === "bent-ax2e") {
    // SO2: ~119 deg between the two S=O bonds
    const half = (119 / 2) * DEG;
    return [
      { dir: norm3(-Math.cos(half), 0, Math.sin(half)), role: "bond", site: null },
      { dir: norm3(-Math.cos(half), 0, -Math.sin(half)), role: "bond", site: null },
      { dir: norm3(1, 0, 0), role: "lone", site: null }
    ];
  }

  if (id === "trigonal-pyramidal-ax3e") {
    // NH3: H-N-H = 107.3 deg; 1 - 1.5 sin^2(beta) = cos(theta)
    const theta = 107.3 * DEG;
    const sinBeta = Math.sqrt((1 - Math.cos(theta)) / 1.5);
    const cosBeta = Math.sqrt(Math.max(0, 1 - sinBeta * sinBeta));
    const bonds = [0, 1, 2].map((k) => {
      const phi = (k * 2 * Math.PI) / 3;
      return {
        dir: norm3(sinBeta * Math.cos(phi), -cosBeta, sinBeta * Math.sin(phi)),
        role: "bond",
        site: null
      };
    });
    return [...bonds, { dir: norm3(0, 1, 0), role: "lone", site: null }];
  }

  if (id === "bent-ax2e2") {
    // H2O: H-O-H = 104.5 deg in xy-plane, lone pairs in perpendicular xz-plane
    const halfBond = (104.5 / 2) * DEG;
    const halfLp = (114 / 2) * DEG;
    return [
      { dir: norm3(-Math.cos(halfBond), Math.sin(halfBond), 0), role: "bond", site: null },
      { dir: norm3(-Math.cos(halfBond), -Math.sin(halfBond), 0), role: "bond", site: null },
      { dir: norm3(Math.cos(halfLp), 0, Math.sin(halfLp)), role: "lone", site: null },
      { dir: norm3(Math.cos(halfLp), 0, -Math.sin(halfLp)), role: "lone", site: null }
    ];
  }

  if (id === "seesaw-ax4e") {
    // SF4: ax-ax ~173 deg (3.5 deg away from lone pair), eq-eq ~101.6 deg
    const axTilt = 3.5 * DEG;
    const eqHalf = (101.6 / 2) * DEG;
    return [
      { dir: norm3(-Math.sin(axTilt), Math.cos(axTilt), 0), role: "bond", site: "axial" },
      { dir: norm3(-Math.sin(axTilt), -Math.cos(axTilt), 0), role: "bond", site: "axial" },
      { dir: norm3(-Math.cos(eqHalf), 0, Math.sin(eqHalf)), role: "bond", site: "equatorial" },
      { dir: norm3(-Math.cos(eqHalf), 0, -Math.sin(eqHalf)), role: "bond", site: "equatorial" },
      { dir: norm3(1, 0, 0), role: "lone", site: "equatorial" }
    ];
  }

  if (id === "t-shaped-ax3e2") {
    // ClF3: ax-eq ~87.5 deg, ax-ax ~175 deg
    const axEq = 87.5 * DEG;
    const lpHalf = 62 * DEG;
    return [
      { dir: norm3(-Math.cos(axEq), Math.sin(axEq), 0), role: "bond", site: "axial" },
      { dir: norm3(-Math.cos(axEq), -Math.sin(axEq), 0), role: "bond", site: "axial" },
      { dir: norm3(-1, 0, 0), role: "bond", site: "equatorial" },
      { dir: norm3(Math.cos(lpHalf), 0, Math.sin(lpHalf)), role: "lone", site: "equatorial" },
      { dir: norm3(Math.cos(lpHalf), 0, -Math.sin(lpHalf)), role: "lone", site: "equatorial" }
    ];
  }

  if (id === "square-pyramidal-ax5e") {
    // BrF5: axial-basal ~84.8 deg (basal bonds tilt 5.2 deg upward toward +y)
    const tiltUp = (90 - 84.8) * DEG;
    const c = Math.cos(tiltUp);
    const s = Math.sin(tiltUp);
    return [
      { dir: norm3(c, s, 0), role: "bond", site: null },
      { dir: norm3(-c, s, 0), role: "bond", site: null },
      { dir: norm3(0, s, c), role: "bond", site: null },
      { dir: norm3(0, s, -c), role: "bond", site: null },
      { dir: norm3(0, 1, 0), role: "bond", site: null },
      { dir: norm3(0, -1, 0), role: "lone", site: null }
    ];
  }

  // Symmetric configurations (AX2, AX3, AX4, AX5, AX2E3, AX6, AX4E2) match ideal angles by symmetry
  return getDomainVectors(geom, "ideal");
}

/**
 * Compute unique pairwise angles (rounded to 0.1 deg) among selected domain vectors.
 * Returns up to `maxCount` representative pairs.
 */
export function getUniqueAnglePairs(domains, visibleIndices, maxCount = 3) {
  const seen = new Set();
  const pairs = [];

  for (let a = 0; a < visibleIndices.length && pairs.length < maxCount; a++) {
    for (let b = a + 1; b < visibleIndices.length && pairs.length < maxCount; b++) {
      const i = visibleIndices[a];
      const j = visibleIndices[b];
      const d1 = domains[i].dir;
      const d2 = domains[j].dir;
      const clampedDot = Math.max(-1, Math.min(1, dot3(d1, d2)));
      const deg = Math.round(Math.acos(clampedDot) * RAD_TO_DEG * 10) / 10;
      const key = deg.toFixed(1);
      if (seen.has(key)) continue;
      seen.add(key);

      const labelText =
        Math.abs(deg - 109.5) < 0.15
          ? "109.5°"
          : Number.isInteger(deg) || Math.abs(deg - Math.round(deg)) < 0.06
            ? `${Math.round(deg)}°`
            : `${deg.toFixed(1)}°`;

      pairs.push({ i, j, d1, d2, deg, labelText });
    }
  }
  return pairs;
}

/**
 * Project a 3D point into 2D viewport coordinates using yaw & pitch Euler angles.
 * Used for lightweight 2D SVG reference figures, quiz snapshots, and WebGL fallback.
 */
export function project3D(vec, yaw = 0.52, pitch = 0.34) {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  // Rotate around Y (yaw)
  const x1 = vec[0] * cy + vec[2] * sy;
  const y1 = vec[1];
  const z1 = -vec[0] * sy + vec[2] * cy;

  // Rotate around X (pitch)
  const x2 = x1;
  const y2 = y1 * cp - z1 * sp;
  const z2 = y1 * sp + z1 * cp;

  return { x: x2, y: -y2, z: z2 };
}
