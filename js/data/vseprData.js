/**
 * Convert ASCII digits in a number or string into Unicode subscripts.
 * @param {number|string} value
 * @returns {string}
 */
export function sub(value) {
  return String(value).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[d]);
}

/**
 * Format AXE notation from bonding domain count (X) and lone pair count (E).
 * @param {number} bonding
 * @param {number} lone
 * @returns {string}
 */
export function axe(bonding, lone) {
  const xPart = "AX" + (bonding > 1 ? sub(bonding) : "");
  const ePart = lone ? "E" + (lone > 1 ? sub(lone) : "") : "";
  return xPart + ePart;
}

/**
 * All 13 core VSEPR geometries across steric numbers 2 to 6.
 * Preserves all original configurations, angles, examples, and explanations
 * from the baseline artifact while enriching them with ideal vs. observed angles
 * and representative atom metadata.
 */
export const GEOMETRIES = [
  {
    id: "linear-ax2",
    hybridization: "sp",
    bonding: 2,
    lone: 0,
    stericNumber: 2,
    electronGeometry: "Linear",
    molecularGeometry: "Linear",
    idealAngles: "180°",
    angles: "180°",
    observedNote: "180° (exact by symmetry in CO₂)",
    example: "CO₂",
    moreExamples: "BeCl₂, HCN, CS₂",
    centralSymbol: "C",
    terminalSymbol: "O",
    bondOrder: 2,
    why: "Two domains get as far apart as possible, so they sit opposite each other.",
    compressionNote:
      "Each C=O double bond acts as one bonding domain. Symmetric 180° placement makes CO₂ nonpolar.",
    polarity: "Nonpolar (symmetric linear dipoles cancel)"
  },
  {
    id: "trigonal-planar-ax3",
    hybridization: "sp²",
    bonding: 3,
    lone: 0,
    stericNumber: 3,
    electronGeometry: "Trigonal Planar",
    molecularGeometry: "Trigonal Planar",
    idealAngles: "120°",
    angles: "120°",
    observedNote: "120° (exact by planar symmetry in BF₃)",
    example: "BF₃",
    moreExamples: "BCl₃, SO₃, CO₃²⁻",
    centralSymbol: "B",
    terminalSymbol: "F",
    bondOrder: 1,
    why: "Three domains spread out flat in a triangle.",
    compressionNote:
      "All three bonding domains lie in one plane at 120° intervals with zero lone pairs.",
    polarity: "Nonpolar when all terminal atoms are identical"
  },
  {
    id: "bent-ax2e",
    hybridization: "sp²",
    bonding: 2,
    lone: 1,
    stericNumber: 3,
    electronGeometry: "Trigonal Planar",
    molecularGeometry: "Bent",
    idealAngles: "120°",
    angles: "<120°",
    observedNote: "≈119° in SO₂ (≈116.8° in O₃)",
    example: "SO₂",
    moreExamples: "O₃, NO₂⁻, SnCl₂",
    centralSymbol: "S",
    terminalSymbol: "O",
    bondOrder: 2,
    why: "The lone pair takes one corner of the triangle and squeezes the two bonds below 120°.",
    compressionNote:
      "One trigonal-planar corner holds a lone pair rather than an atom, compressing the O–S–O angle slightly below 120°.",
    polarity: "Polar (bent shape produces a net dipole)"
  },
  {
    id: "tetrahedral-ax4",
    hybridization: "sp³",
    bonding: 4,
    lone: 0,
    stericNumber: 4,
    electronGeometry: "Tetrahedral",
    molecularGeometry: "Tetrahedral",
    idealAngles: "109.5°",
    angles: "109.5°",
    observedNote: "109.5° (exact arccos(-1/3) ≈ 109.47° in CH₄)",
    example: "CH₄",
    moreExamples: "CCl₄, SiH₄, NH₄⁺",
    centralSymbol: "C",
    terminalSymbol: "H",
    bondOrder: 1,
    why: "Four domains point to the corners of a tetrahedron.",
    compressionNote:
      "Because all four domains are identical bonding pairs, every H–C–H angle equals the ideal 109.5° tetrahedral angle.",
    polarity: "Nonpolar when all four outer atoms match"
  },
  {
    id: "trigonal-pyramidal-ax3e",
    hybridization: "sp³",
    bonding: 3,
    lone: 1,
    stericNumber: 4,
    electronGeometry: "Tetrahedral",
    molecularGeometry: "Trigonal Pyramidal",
    idealAngles: "109.5°",
    angles: "≈107°",
    observedNote: "≈107.3° in NH₃",
    example: "NH₃",
    moreExamples: "PH₃, PCl₃, H₃O⁺",
    centralSymbol: "N",
    terminalSymbol: "H",
    bondOrder: 1,
    why: "One corner is a lone pair; the three atoms form a pyramid and the lone pair pushes them closer.",
    compressionNote:
      "The nitrogen lone pair spreads closer to the central nucleus than an N–H bond, squeezing H–N–H from 109.5° to ≈107°.",
    polarity: "Polar (asymmetric pyramid)"
  },
  {
    id: "bent-ax2e2",
    hybridization: "sp³",
    bonding: 2,
    lone: 2,
    stericNumber: 4,
    electronGeometry: "Tetrahedral",
    molecularGeometry: "Bent",
    idealAngles: "109.5°",
    angles: "≈104.5°",
    observedNote: "≈104.5° in H₂O",
    example: "H₂O",
    moreExamples: "H₂S, OF₂, ClO₂⁻",
    centralSymbol: "O",
    terminalSymbol: "H",
    bondOrder: 1,
    why: "Two lone pairs repel the bonds more strongly, giving a bent shape.",
    compressionNote:
      "Two lone pairs create both LP–LP and stronger LP–BP repulsion, compressing the H–O–H bond angle to ≈104.5°.",
    polarity: "Strongly polar"
  },
  {
    id: "trigonal-bipyramidal-ax5",
    hybridization: "sp³d",
    bonding: 5,
    lone: 0,
    stericNumber: 5,
    electronGeometry: "Trigonal Bipyramidal",
    molecularGeometry: "Trigonal Bipyramidal",
    idealAngles: "90°, 120°, 180°",
    angles: "90°, 120°, 180°",
    observedNote: "90° (ax–eq), 120° (eq–eq), 180° (ax–ax) in PCl₅",
    example: "PCl₅",
    moreExamples: "PF₅, AsF₅, SbCl₅",
    centralSymbol: "P",
    terminalSymbol: "Cl",
    bondOrder: 1,
    why: "Two axial atoms (180° apart) and three equatorial atoms in a plane (120°).",
    compressionNote:
      "Unlike tetrahedra or octahedra, 5-domain geometry has two inequivalent sites: axial (three 90° neighbors) and equatorial (two 90° neighbors).",
    polarity: "Nonpolar when all five outer atoms match"
  },
  {
    id: "seesaw-ax4e",
    hybridization: "sp³d",
    bonding: 4,
    lone: 1,
    stericNumber: 5,
    electronGeometry: "Trigonal Bipyramidal",
    molecularGeometry: "Seesaw",
    idealAngles: "90°, 120°, 180°",
    angles: "<90°, <120°, ≈180°",
    observedNote: "≈87.8° (ax–eq), ≈101.6° (eq–eq), ≈173° (ax–ax) in SF₄",
    example: "SF₄",
    moreExamples: "TeCl₄, IF₄⁺, XeO₂F₂",
    centralSymbol: "S",
    terminalSymbol: "F",
    bondOrder: 1,
    why: "The lone pair sits in an equatorial position, where it has more room (fewer 90° repulsions).",
    compressionNote:
      "An equatorial lone pair has only two 90° interactions (vs. three if axial) and bends both axial and equatorial bonds away from itself.",
    polarity: "Polar"
  },
  {
    id: "t-shaped-ax3e2",
    hybridization: "sp³d",
    bonding: 3,
    lone: 2,
    stericNumber: 5,
    electronGeometry: "Trigonal Bipyramidal",
    molecularGeometry: "T-shaped",
    idealAngles: "90°, 180°",
    angles: "≈90°, ≈180°",
    observedNote: "≈87.5° (ax–eq), ≈175° (ax–ax) in ClF₃",
    example: "ClF₃",
    moreExamples: "BrF₃, IF₃",
    centralSymbol: "Cl",
    terminalSymbol: "F",
    bondOrder: 1,
    why: "Two equatorial lone pairs leave three atoms in a T.",
    compressionNote:
      "Both lone pairs occupy equatorial positions to avoid 90° LP–LP repulsions, nudging the two axial fluorines slightly toward the remaining equatorial F.",
    polarity: "Polar"
  },
  {
    id: "linear-ax2e3",
    hybridization: "sp³d",
    bonding: 2,
    lone: 3,
    stericNumber: 5,
    electronGeometry: "Trigonal Bipyramidal",
    molecularGeometry: "Linear",
    idealAngles: "180°",
    angles: "180°",
    observedNote: "180° (exact by symmetry in XeF₂)",
    example: "XeF₂",
    moreExamples: "I₃⁻, KrF₂, ICl₂⁻",
    centralSymbol: "Xe",
    terminalSymbol: "F",
    bondOrder: 1,
    why: "Three equatorial lone pairs fill the plane, leaving the two axial atoms in a line.",
    compressionNote:
      "Three symmetric equatorial lone pairs at 120° cancel lateral repulsions, keeping the two axial F atoms at an exact 180° angle.",
    polarity: "Nonpolar (symmetric linear arrangement)"
  },
  {
    id: "octahedral-ax6",
    hybridization: "sp³d²",
    bonding: 6,
    lone: 0,
    stericNumber: 6,
    electronGeometry: "Octahedral",
    molecularGeometry: "Octahedral",
    idealAngles: "90°, 180°",
    angles: "90°, 180°",
    observedNote: "90° (adjacent), 180° (opposite) in SF₆",
    example: "SF₆",
    moreExamples: "SeF₆, PF₆⁻, SiF₆²⁻",
    centralSymbol: "S",
    terminalSymbol: "F",
    bondOrder: 1,
    why: "Six domains point along ±x, ±y, ±z.",
    compressionNote:
      "All six octahedral positions are geometrically equivalent with 90° adjacent and 180° opposite angles.",
    polarity: "Nonpolar when all six outer atoms match"
  },
  {
    id: "square-pyramidal-ax5e",
    hybridization: "sp³d²",
    bonding: 5,
    lone: 1,
    stericNumber: 6,
    electronGeometry: "Octahedral",
    molecularGeometry: "Square Pyramidal",
    idealAngles: "90°, 180°",
    angles: "≈90°, ≈180°",
    observedNote: "≈84.8° (ax–basal) in BrF₅",
    example: "BrF₅",
    moreExamples: "IF₅, ClF₅, XeOF₄",
    centralSymbol: "Br",
    terminalSymbol: "F",
    bondOrder: 1,
    why: "One lone pair replaces one vertex; the five atoms form a square pyramid.",
    compressionNote:
      "Because all six octahedral sites are equivalent, the single lone pair can take any vertex and slightly pushes the four basal bonds upward (<90°).",
    polarity: "Polar"
  },
  {
    id: "square-planar-ax4e2",
    hybridization: "sp³d²",
    bonding: 4,
    lone: 2,
    stericNumber: 6,
    electronGeometry: "Octahedral",
    molecularGeometry: "Square Planar",
    idealAngles: "90°, 180°",
    angles: "90°, 180°",
    observedNote: "90° (adjacent), 180° (opposite) in XeF₄",
    example: "XeF₄",
    moreExamples: "ICl₄⁻, BrF₄⁻, PtCl₄²⁻",
    centralSymbol: "Xe",
    terminalSymbol: "F",
    bondOrder: 1,
    why: "Two lone pairs sit opposite each other (180°), leaving a flat square of atoms.",
    compressionNote:
      "Placing the two lone pairs 180° apart minimizes LP–LP repulsion and cancels axial distortion, leaving an exact 90° square plane.",
    polarity: "Nonpolar (symmetric square plane)"
  }
];

/**
 * Five hybridization / steric-number families from 2 to 6 electron domains.
 */
export const HYBRIDIZATIONS = {
  sp: {
    key: "sp",
    dom: 2,
    eg: "Linear",
    ang: "180°",
    mix: "1 s + 1 p",
    how: "One s and one p orbital blend into 2 equal sp orbitals pointing in opposite directions."
  },
  "sp²": {
    key: "sp²",
    dom: 3,
    eg: "Trigonal Planar",
    ang: "120°",
    mix: "1 s + 2 p",
    how: "One s and two p orbitals blend into 3 sp² orbitals in one plane, 120° apart."
  },
  "sp³": {
    key: "sp³",
    dom: 4,
    eg: "Tetrahedral",
    ang: "109.5°",
    mix: "1 s + 3 p",
    how: "One s and three p orbitals blend into 4 sp³ orbitals aimed at the corners of a tetrahedron."
  },
  "sp³d": {
    key: "sp³d",
    dom: 5,
    eg: "Trigonal Bipyramidal",
    ang: "90°, 120°, 180°",
    mix: "1 s + 3 p + 1 d",
    how: "Adding one d orbital gives 5 hybrids: 2 axial and 3 equatorial. Lone pairs prefer equatorial spots."
  },
  "sp³d²": {
    key: "sp³d²",
    dom: 6,
    eg: "Octahedral",
    ang: "90°, 180°",
    mix: "1 s + 3 p + 2 d",
    how: "Two d orbitals give 6 hybrids along ±x, ±y, ±z. All positions are equivalent, so the first lone pair can go anywhere and the second goes opposite it."
  }
};

/**
 * Filter GEOMETRIES belonging to a hybridization label.
 * @param {string} hybridization
 */
export function shapesOf(hybridization) {
  return GEOMETRIES.filter((g) => g.hybridization === hybridization);
}

/**
 * Find a geometry record by bonding domain count X and lone pair count E.
 * @param {number} bonding
 * @param {number} lone
 */
export function findGeometry(bonding, lone) {
  return GEOMETRIES.find((g) => g.bonding === bonding && g.lone === lone) || null;
}

/**
 * Key glossary entries and formulas for the Scientific Reference section.
 */
export const GLOSSARY_TERMS = [
  {
    term: "VSEPR Theory",
    definition:
      "Valence Shell Electron Pair Repulsion theory predicts 3D molecular shapes because electron domains around a central atom repel one another and arrange as far apart as possible."
  },
  {
    term: "Electron Domain (Steric Number)",
    definition:
      "A region of high electron density on a central atom: each single bond, double bond, triple bond, or lone pair counts as one electron domain (SN = X + E)."
  },
  {
    term: "Bonding Domain (X)",
    definition:
      "An atom bonded to the central atom (whether joined by a single, double, or triple bond). X corresponds to the subscript in AXₙEₘ notation."
  },
  {
    term: "Lone Pair (E)",
    definition:
      "A non-bonding valence electron pair localized on the central atom. Because it belongs to only one nucleus, its electron cloud is broader and creates stronger repulsion than a bonding pair."
  },
  {
    term: "Electron-Domain Geometry",
    definition:
      "The 3D spatial arrangement of ALL electron domains (both bonding pairs and lone pairs) around the central atom."
  },
  {
    term: "Molecular Geometry",
    definition:
      "The 3D arrangement of the atomic nuclei (bonded atoms only). Lone pairs are not included in the shape name, even though their repulsion sets the bond angles."
  },
  {
    term: "Repulsion Hierarchy",
    definition:
      "Lone pair–lone pair (LP–LP) > lone pair–bonding pair (LP–BP) > bonding pair–bonding pair (BP–BP). This hierarchy explains why lone pairs compress adjacent bond angles."
  },
  {
    term: "Axial vs. Equatorial Positions",
    definition:
      "In a trigonal bipyramidal (5-domain) arrangement, axial positions lie along the 180° top–bottom axis (three 90° neighbors), while equatorial positions form the 120° middle triangle (only two 90° neighbors)."
  },
  {
    term: "Idealized vs. Observed Angles",
    definition:
      "Idealized angles assume equal repulsion across all domains (e.g., 109.5° tetrahedral). Observed angles in real molecules are smaller when asymmetric lone pairs push bonding pairs closer (e.g., 107.3° in NH₃, 104.5° in H₂O)."
  },
  {
    term: "Hybridization Labels (sp–sp³d²)",
    definition:
      "Orbitals on a central atom mix mathematically into hybrid orbitals matching the steric number. Note: for 5- and 6-domain main-group molecules (PCl₅, SF₆), sp³d and sp³d² remain useful domain-counting labels, while modern quantum chemistry describes them using delocalized multi-center bonding."
  }
];
