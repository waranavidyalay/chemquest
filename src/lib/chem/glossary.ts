// ChemQuest — Chemistry Glossary dataset (Task ID: 16).
//
// ~45 key chemistry terms covering atoms, bonds, reactions, properties, and
// states of matter. Definitions are short, accurate, and kid-friendly (ages
// 10-18+). Search is case-insensitive over both `term` and `definition`.
//
// Exported API:
//   type GlossaryCategory = "atom" | "bond" | "reaction" | "property" | "state";
//   interface GlossaryEntry { term; definition; category; }
//   const GLOSSARY: GlossaryEntry[];
//   function searchGlossary(query: string): GlossaryEntry[];

export type GlossaryCategory = "atom" | "bond" | "reaction" | "property" | "state";

export interface GlossaryEntry {
  term: string;
  definition: string;
  category: GlossaryCategory;
}

export const GLOSSARY: GlossaryEntry[] = [
  // ---- Atom & subatomic structure ----
  {
    term: "Atom",
    definition:
      "The smallest unit of an element that retains its chemical identity. Made of a dense nucleus (protons + neutrons) surrounded by electrons.",
    category: "atom",
  },
  {
    term: "Element",
    definition:
      "A pure substance made of only one kind of atom. There are 118 known elements, organised in the periodic table.",
    category: "atom",
  },
  {
    term: "Proton",
    definition:
      "A positively charged subatomic particle in the nucleus. The number of protons defines which element an atom is.",
    category: "atom",
  },
  {
    term: "Neutron",
    definition:
      "An electrically neutral subatomic particle in the nucleus. It contributes to atomic mass and stabilises the nucleus.",
    category: "atom",
  },
  {
    term: "Electron",
    definition:
      "A negatively charged subatomic particle that orbits the nucleus in shells. Electrons determine how an atom bonds.",
    category: "atom",
  },
  {
    term: "Nucleus",
    definition:
      "The dense, positively charged centre of an atom containing protons and neutrons. Almost all the atom's mass is here.",
    category: "atom",
  },
  {
    term: "Isotope",
    definition:
      "Atoms of the same element with different numbers of neutrons — same atomic number, different mass number.",
    category: "atom",
  },
  {
    term: "Ion",
    definition:
      "An atom or molecule that has gained or lost one or more electrons, giving it a net electrical charge.",
    category: "atom",
  },
  {
    term: "Cation",
    definition:
      "A positively charged ion formed when an atom loses electrons (e.g. Na⁺).",
    category: "atom",
  },
  {
    term: "Anion",
    definition:
      "A negatively charged ion formed when an atom gains electrons (e.g. Cl⁻).",
    category: "atom",
  },
  {
    term: "Atomic Number",
    definition:
      "The number of protons in an atom's nucleus. Symbol Z. It uniquely identifies an element.",
    category: "atom",
  },
  {
    term: "Mass Number",
    definition:
      "The total count of protons plus neutrons in an atom's nucleus. Symbol A.",
    category: "atom",
  },
  {
    term: "Valence Electron",
    definition:
      "An electron in the outermost shell of an atom. Valence electrons drive chemical bonding and reactivity.",
    category: "atom",
  },
  {
    term: "Electron Shell",
    definition:
      "A grouping of electrons around the nucleus at roughly the same energy level, labelled n = 1, 2, 3…",
    category: "atom",
  },
  {
    term: "Orbital",
    definition:
      "A wave-like region around the nucleus where an electron can be found with high probability (s, p, d, f).",
    category: "atom",
  },
  {
    term: "Electron Configuration",
    definition:
      "The arrangement of an atom's electrons across its shells and subshells (e.g. 1s² 2s² 2p⁶ for Ne).",
    category: "atom",
  },
  {
    term: "Octet Rule",
    definition:
      "Atoms tend to gain, lose, or share electrons until they have 8 in their outer shell — a noble-gas configuration.",
    category: "atom",
  },

  // ---- Bonds & molecules ----
  {
    term: "Molecule",
    definition:
      "A group of two or more atoms held together by covalent bonds. The smallest unit of a covalent compound.",
    category: "bond",
  },
  {
    term: "Compound",
    definition:
      "A substance made of two or more different elements chemically combined in a fixed ratio (e.g. H₂O, NaCl).",
    category: "bond",
  },
  {
    term: "Ionic Bond",
    definition:
      "A bond formed when one atom transfers electrons to another, producing oppositely charged ions that attract.",
    category: "bond",
  },
  {
    term: "Covalent Bond",
    definition:
      "A bond formed when two atoms share one or more pairs of electrons. Typical between nonmetals.",
    category: "bond",
  },
  {
    term: "Metallic Bond",
    definition:
      "The bond between positive metal ions and the sea of delocalised electrons flowing around them.",
    category: "bond",
  },
  {
    term: "Hydrogen Bond",
    definition:
      "A weak attractive force between a hydrogen atom bonded to N, O, or F and a nearby electronegative atom.",
    category: "bond",
  },
  {
    term: "Polar",
    definition:
      "Describes a bond or molecule with an uneven distribution of charge — one end partially positive, the other negative.",
    category: "bond",
  },
  {
    term: "Nonpolar",
    definition:
      "Describes a bond or molecule with an even distribution of charge — no significant positive or negative ends.",
    category: "bond",
  },

  // ---- Reactions ----
  {
    term: "Catalyst",
    definition:
      "A substance that speeds up a chemical reaction without being consumed by lowering the activation energy.",
    category: "reaction",
  },
  {
    term: "Exothermic",
    definition:
      "Describes a reaction that releases energy to its surroundings, usually as heat or light (e.g. combustion).",
    category: "reaction",
  },
  {
    term: "Endothermic",
    definition:
      "Describes a reaction that absorbs energy from its surroundings, causing a drop in temperature (e.g. melting ice).",
    category: "reaction",
  },
  {
    term: "Oxidation",
    definition:
      "A process in which an atom loses electrons (or gains oxygen). Half of a redox reaction.",
    category: "reaction",
  },
  {
    term: "Reduction",
    definition:
      "A process in which an atom gains electrons (or loses oxygen). Half of a redox reaction.",
    category: "reaction",
  },
  {
    term: "Redox",
    definition:
      "A reaction involving simultaneous oxidation and reduction. Remember: OIL RIG (Oxidation Is Loss, Reduction Is Gain).",
    category: "reaction",
  },
  {
    term: "Limiting Reagent",
    definition:
      "The reactant that is completely consumed first in a reaction, limiting how much product can form.",
    category: "reaction",
  },
  {
    term: "Synthesis",
    definition:
      "A reaction in which two or more simple substances combine to form a more complex product (A + B → AB).",
    category: "reaction",
  },
  {
    term: "Decomposition",
    definition:
      "A reaction in which a compound breaks down into simpler substances (AB → A + B).",
    category: "reaction",
  },
  {
    term: "Combustion",
    definition:
      "A rapid reaction of a substance with oxygen, releasing energy as heat and light (e.g. burning fuel).",
    category: "reaction",
  },

  // ---- Properties ----
  {
    term: "Electronegativity",
    definition:
      "A measure of how strongly an atom attracts shared electrons in a bond. Increases up and to the right of the table.",
    category: "property",
  },
  {
    term: "Ionization Energy",
    definition:
      "The energy required to remove an electron from a gaseous atom. Higher = the electron is held more tightly.",
    category: "property",
  },
  {
    term: "Atomic Radius",
    definition:
      "A measure of the size of an atom, typically half the distance between two bonded nuclei of the same element.",
    category: "property",
  },
  {
    term: "Acid",
    definition:
      "A substance that donates hydrogen ions (H⁺) in water and has a pH below 7. Tastes sour and turns litmus red.",
    category: "property",
  },
  {
    term: "Base",
    definition:
      "A substance that accepts H⁺ (or releases OH⁻) in water and has a pH above 7. Tastes bitter and turns litmus blue.",
    category: "property",
  },
  {
    term: "pH",
    definition:
      "A logarithmic scale (0–14) measuring how acidic or basic a solution is. pH 7 is neutral; lower is acidic, higher is basic.",
    category: "property",
  },
  {
    term: "Mole",
    definition:
      "The SI unit for amount of substance. One mole contains exactly 6.022 × 10²³ particles (Avogadro's number).",
    category: "property",
  },
  {
    term: "Avogadro's Number",
    definition:
      "The number of particles in one mole: 6.022 × 10²³. Links the atomic scale to amounts you can weigh.",
    category: "property",
  },

  // ---- States of matter ----
  {
    term: "Salt",
    definition:
      "An ionic compound formed when an acid neutralises a base. Table salt (NaCl) is the most familiar example.",
    category: "state",
  },
  {
    term: "Precipitate",
    definition:
      "An insoluble solid that forms and separates out when two solutions react together.",
    category: "state",
  },

  // ---- Extended atom & quantum theory ----
  {
    term: "Allotrope",
    definition:
      "Different structural forms of the same element in the same physical state — e.g. diamond, graphite, and graphene are all carbon allotropes.",
    category: "atom",
  },
  {
    term: "Atomic Mass Unit",
    definition:
      "A unit of mass equal to 1/12 the mass of a carbon-12 atom (≈ 1.66 × 10⁻²⁴ g). Symbol u or amu. Used to express atomic and molecular masses.",
    category: "atom",
  },
  {
    term: "Mass Spectrometry",
    definition:
      "An analytical technique that sorts atoms or molecules by their mass-to-charge ratio, revealing isotopic composition and molecular structure.",
    category: "atom",
  },
  {
    term: "Quantum Number",
    definition:
      "A set of four numbers (n, l, mₗ, mₛ) that uniquely describe an electron's energy, shape, orientation, and spin in an atom.",
    category: "atom",
  },
  {
    term: "Aufbau Principle",
    definition:
      "Electrons fill atomic orbitals from the lowest energy level upward before occupying higher ones (e.g. 1s before 2s before 2p).",
    category: "atom",
  },
  {
    term: "Hund's Rule",
    definition:
      "Electrons occupy degenerate (equal-energy) orbitals singly, with parallel spins, before any orbital gets a second electron.",
    category: "atom",
  },
  {
    term: "Pauli Exclusion Principle",
    definition:
      "No two electrons in the same atom can have the same set of four quantum numbers — an orbital holds at most two electrons, with opposite spins.",
    category: "atom",
  },
  {
    term: "Electron Affinity",
    definition:
      "The energy change when a neutral gaseous atom gains an electron. Higher (more negative) values mean the atom more readily accepts electrons.",
    category: "atom",
  },
  {
    term: "Shielding Effect",
    definition:
      "Inner-shell electrons partially block the nucleus's pull on outer electrons, reducing the effective nuclear charge felt by valence electrons.",
    category: "atom",
  },

  // ---- Extended bonds & intermolecular forces ----
  {
    term: "Sigma Bond",
    definition:
      "A single covalent bond formed by head-on overlap of orbitals, with electron density concentrated directly between the two nuclei. Symbol σ.",
    category: "bond",
  },
  {
    term: "Pi Bond",
    definition:
      "A covalent bond formed by side-on overlap of p orbitals, with electron density above and below the bond axis. Symbol π. Forms the second and third bonds in double/triple bonds.",
    category: "bond",
  },
  {
    term: "Resonance",
    definition:
      "When a molecule cannot be described by a single Lewis structure — the real structure is a hybrid of two or more contributing forms (e.g. benzene, ozone).",
    category: "bond",
  },
  {
    term: "Formal Charge",
    definition:
      "The hypothetical charge an atom would have if all bonds were perfectly covalent. Calculated as valence electrons − (non-bonding electrons + ½ bonding electrons).",
    category: "bond",
  },
  {
    term: "Intermolecular Force",
    definition:
      "A weak attractive force between neighbouring molecules (not within them). Determines boiling/melting points and physical state of molecular substances.",
    category: "bond",
  },
  {
    term: "London Dispersion Force",
    definition:
      "The weakest intermolecular force, caused by temporary fluctuations in electron distribution. Present between all molecules; the only force between nonpolar ones.",
    category: "bond",
  },
  {
    term: "Dipole-Dipole",
    definition:
      "An intermolecular force between the partial positive end of one polar molecule and the partial negative end of another. Stronger than dispersion forces.",
    category: "bond",
  },
  {
    term: "Hybridization",
    definition:
      "The mixing of atomic orbitals of similar energy (e.g. one s + three p) to form hybrid orbitals (e.g. sp³) that explain molecular geometry.",
    category: "bond",
  },

  // ---- Extended reactions & nuclear ----
  {
    term: "Stoichiometry",
    definition:
      "The calculation of reactants and products in a chemical reaction using the mole ratios from a balanced equation.",
    category: "reaction",
  },
  {
    term: "Percent Yield",
    definition:
      "The efficiency of a reaction expressed as (actual yield ÷ theoretical yield) × 100%. A reaction rarely produces 100% of the predicted product.",
    category: "reaction",
  },
  {
    term: "Activity Series",
    definition:
      "A ranked list of metals (and hydrogen) by their tendency to lose electrons and react. A more reactive metal displaces a less reactive one from its compounds.",
    category: "reaction",
  },
  {
    term: "Electrolysis",
    definition:
      "Using an electric current to drive a non-spontaneous chemical reaction, such as splitting water into hydrogen and oxygen or plating metal.",
    category: "reaction",
  },
  {
    term: "Half-Life",
    definition:
      "The time required for half of the radioactive atoms in a sample to decay. Each isotope has a characteristic half-life (e.g. C-14 ≈ 5,730 years).",
    category: "reaction",
  },
  {
    term: "Nuclear Fission",
    definition:
      "The splitting of a heavy nucleus (e.g. U-235) into smaller nuclei, releasing energy and neutrons. Powers nuclear reactors and atomic weapons.",
    category: "reaction",
  },
  {
    term: "Nuclear Fusion",
    definition:
      "The combining of light nuclei (e.g. hydrogen into helium) to form a heavier nucleus, releasing vast energy. Powers the Sun and hydrogen bombs.",
    category: "reaction",
  },

  // ---- Extended properties ----
  {
    term: "Molar Mass",
    definition:
      "The mass of one mole of a substance, in grams per mole (g/mol). Numerically equal to the atomic or molecular weight in amu.",
    category: "property",
  },
  {
    term: "Specific Heat",
    definition:
      "The amount of energy (in J) required to raise 1 g of a substance by 1 °C. Water's high specific heat (4.18 J/g·°C) stabilises Earth's climate.",
    category: "property",
  },

  // ---- Extended states of matter ----
  {
    term: "Plasma",
    definition:
      "A high-energy state of matter in which gas atoms are ionised into free electrons and positive ions. Found in stars, lightning, and neon signs.",
    category: "state",
  },
  {
    term: "Supercritical Fluid",
    definition:
      "A state beyond the critical temperature and pressure where distinct liquid and gas phases disappear (e.g. supercritical CO₂ used in decaffeination).",
    category: "state",
  },

  // ---- Quantum theory & light (Task ID: 21c) ----
  {
    term: "Photon",
    definition:
      "A single quantum (packet) of light energy. Its energy equals Planck's constant times the frequency: E = hf. Photons carry energy but have no rest mass.",
    category: "atom",
  },
  {
    term: "Planck's Constant",
    definition:
      "A fundamental constant (h ≈ 6.626 × 10⁻³⁴ J·s) relating a photon's energy to its frequency via E = hf. The 'quantum' in quantum mechanics.",
    category: "atom",
  },
  {
    term: "Ground State",
    definition:
      "The lowest-energy electron arrangement of an atom, in which all electrons occupy the closest available orbitals to the nucleus.",
    category: "atom",
  },
  {
    term: "Excited State",
    definition:
      "An energy state in which an electron has absorbed energy and jumped to a higher orbital than it normally occupies. Unstable — the electron soon falls back, releasing a photon.",
    category: "atom",
  },
  {
    term: "Emission Spectrum",
    definition:
      "The set of distinct wavelengths of light emitted by an excited atom as electrons fall back to lower energy levels. Each element produces a unique 'fingerprint' of colours.",
    category: "atom",
  },
  {
    term: "Flame Test",
    definition:
      "A qualitative test in which a sample is heated in a flame and the colour produced identifies the metal ion present (e.g. sodium gives a bright yellow-orange flame).",
    category: "atom",
  },
  {
    term: "Photoelectric Effect",
    definition:
      "The emission of electrons from a metal surface when light shines on it. Only light above a minimum frequency ejects electrons — evidence that light comes in quanta (photons).",
    category: "atom",
  },
  {
    term: "Work Function",
    definition:
      "The minimum energy needed to eject an electron from a metal surface. If a photon's energy is below this value, no electrons are emitted, no matter how intense the light.",
    category: "atom",
  },
  {
    term: "De Broglie Wavelength",
    definition:
      "The wavelength associated with a moving particle, λ = h/mv. Shows that matter, like light, has wave-like properties — electrons behave as both particles and waves.",
    category: "atom",
  },
  {
    term: "Heisenberg Uncertainty Principle",
    definition:
      "A quantum rule stating you cannot simultaneously know an electron's exact position and momentum — the more precisely one is measured, the less precisely the other can be known.",
    category: "atom",
  },

  // ---- Extended bonds, forces & conductivity (Task ID: 21c) ----
  {
    term: "Coordinate Bond",
    definition:
      "A covalent bond in which both shared electrons come from the same atom (a Lewis base donor). Once formed, it is identical to any other covalent bond. Also called a dative bond.",
    category: "bond",
  },
  {
    term: "Delocalized Electron",
    definition:
      "An electron that is not bound to a single atom or bond but spreads over several atoms (e.g. the π electrons in benzene or the free electrons in a metal).",
    category: "bond",
  },
  {
    term: "Metallic Conductivity",
    definition:
      "The ability of a metal to conduct electric current, arising from its sea of delocalised electrons that are free to move and carry charge through the lattice.",
    category: "bond",
  },
  {
    term: "Band Theory",
    definition:
      "A model explaining conductivity: in solids, atomic orbitals merge into continuous energy bands. Conductors have a partially filled band; insulators have a full band separated from the next by a large gap.",
    category: "bond",
  },
  {
    term: "van der Waals Force",
    definition:
      "The collective name for weak, short-range intermolecular attractions — including London dispersion forces and dipole-dipole interactions — that hold molecules together in liquids and solids.",
    category: "bond",
  },
  {
    term: "Dipole Moment",
    definition:
      "A measure of the separation of charge in a polar molecule, reported in debye (D). Larger values mean a more polar molecule (e.g. water ≈ 1.85 D).",
    category: "bond",
  },
  {
    term: "Polarizability",
    definition:
      "How easily an atom's or molecule's electron cloud is distorted by an external charge, forming a temporary dipole. Larger atoms with more electrons are more polarizable.",
    category: "bond",
  },

  // ---- Reaction kinetics & equilibrium (Task ID: 21c) ----
  {
    term: "Chemical Equilibrium",
    definition:
      "The state of a reversible reaction where the forward and reverse rates are equal, so the concentrations of reactants and products stay constant over time.",
    category: "reaction",
  },
  {
    term: "Reversible Reaction",
    definition:
      "A reaction that can proceed in both directions — reactants form products, and products can reform reactants. Indicated by the ⇌ symbol.",
    category: "reaction",
  },
  {
    term: "Le Chatelier's Principle",
    definition:
      "If a system at equilibrium is disturbed (by changing concentration, pressure, or temperature), it shifts to partially counteract the change and restore equilibrium.",
    category: "reaction",
  },
  {
    term: "Collision Theory",
    definition:
      "A model stating that reactions occur only when reactant particles collide with sufficient energy (≥ activation energy) and the correct orientation.",
    category: "reaction",
  },
  {
    term: "Transition State",
    definition:
      "The highest-energy, short-lived arrangement of atoms during a reaction — the peak of the energy barrier. Bonds are partially broken and partially formed.",
    category: "reaction",
  },
  {
    term: "Rate Constant",
    definition:
      "A number (k) that links reaction rate to reactant concentrations in the rate law. Larger k means a faster reaction; k increases with temperature (Arrhenius equation).",
    category: "reaction",
  },
  {
    term: "Homogeneous Catalyst",
    definition:
      "A catalyst in the same phase as the reactants (e.g. an acid in aqueous solution). It forms short-lived intermediates that lower the activation energy.",
    category: "reaction",
  },
  {
    term: "Heterogeneous Catalyst",
    definition:
      "A catalyst in a different phase from the reactants, usually a solid surface on which gas or liquid reactants adsorb and react (e.g. the catalytic converter in a car exhaust).",
    category: "reaction",
  },

  // ---- Extended periodic property trends (Task ID: 21c) ----
  {
    term: "Ionic Radius",
    definition:
      "The radius of an ion in a crystal lattice. Cations are smaller than their parent atoms (electrons lost); anions are larger (electrons gained).",
    category: "property",
  },
  {
    term: "First Ionization Energy",
    definition:
      "The energy required to remove the most loosely held (outermost) electron from a neutral gaseous atom. Increases across a period and decreases down a group.",
    category: "property",
  },
  {
    term: "Electronegativity Trend",
    definition:
      "The pattern by which electronegativity increases from left to right across a period and decreases down a group, making fluorine the most electronegative element.",
    category: "property",
  },
  {
    term: "Melting Point Trend",
    definition:
      "How melting points vary across the periodic table — generally rising to the middle of a period (where strong metallic or covalent bonding peaks) then falling toward the noble gases.",
    category: "property",
  },

  // ---- Extended states of matter (Task ID: 21c) ----
  {
    term: "Sublimation",
    definition:
      "The phase change in which a solid turns directly into a gas without passing through the liquid state (e.g. dry ice, mothballs, iodine crystals).",
    category: "state",
  },
  {
    term: "Deposition",
    definition:
      "The phase change in which a gas turns directly into a solid without becoming a liquid first (e.g. frost forming on a cold window). The reverse of sublimation.",
    category: "state",
  },

  // ---- Task 23c: extended atom & quantum theory ----
  {
    term: "Bohr Model",
    definition:
      "Niels Bohr's 1913 model of the atom in which electrons orbit the nucleus in fixed circular paths (shells) at specific energy levels. Electrons jump between shells by absorbing or emitting photons.",
    category: "atom",
  },
  {
    term: "Line Spectrum",
    definition:
      "A pattern of distinct coloured lines seen when light from an excited element is passed through a prism. Each line is one electron energy-level transition — proof that energy is quantised.",
    category: "atom",
  },
  {
    term: "Lyman Series",
    definition:
      "The set of ultraviolet spectral lines produced when an electron in a hydrogen atom falls to the n = 1 (ground) level from a higher one.",
    category: "atom",
  },
  {
    term: "Balmer Series",
    definition:
      "The set of visible spectral lines produced when an electron in a hydrogen atom falls to the n = 2 level from a higher one. Includes the red Hα line seen in glowing nebulae.",
    category: "atom",
  },
  {
    term: "Principal Quantum Number",
    definition:
      "The quantum number n (1, 2, 3…) that labels an electron's main energy level or shell. Larger n means the electron is, on average, farther from the nucleus and has higher energy.",
    category: "atom",
  },
  {
    term: "Azimuthal Quantum Number",
    definition:
      "The quantum number l (0 to n−1) that describes the shape of an orbital: 0 = s, 1 = p, 2 = d, 3 = f. Also called the angular-momentum quantum number.",
    category: "atom",
  },
  {
    term: "Magnetic Quantum Number",
    definition:
      "The quantum number mₗ (−l to +l) that describes an orbital's orientation in space. A p subshell (l = 1) has three values: −1, 0, +1 — the three p orbitals.",
    category: "atom",
  },
  {
    term: "Spin Quantum Number",
    definition:
      "The quantum number mₛ (+½ or −½) that describes an electron's intrinsic spin. Two electrons in the same orbital must have opposite spins (Pauli exclusion).",
    category: "atom",
  },
  {
    term: "Penetration Effect",
    definition:
      "The ability of an electron in an inner subshell (especially s) to spend part of its time close to the nucleus, lowering its energy below that of higher subshells in the same shell.",
    category: "atom",
  },
  {
    term: "Effective Nuclear Charge",
    definition:
      "The net positive pull an outer electron actually feels from the nucleus, after inner electrons shield some of the full nuclear charge. Symbol Zₑff. Increases across a period.",
    category: "atom",
  },
  {
    term: "Lanthanide Contraction",
    definition:
      "The steady shrinkage of atomic radius across the lanthanide series (z = 57–71) caused by poor shielding of the increasing nuclear charge by 4f electrons. Makes the 5d metals unusually small and dense.",
    category: "atom",
  },
  {
    term: "Block (s/p/d/f)",
    definition:
      "The grouping of periodic-table columns by the highest-energy subshell being filled: s-block = groups 1–2, d-block = transition metals, p-block = groups 13–18, f-block = lanthanides & actinides.",
    category: "atom",
  },
  {
    term: "Shielding Constant",
    definition:
      "A calculated number (S) representing how much an electron is shielded by inner electrons. The effective nuclear charge is Zₑff = Z − S.",
    category: "atom",
  },

  // ---- Task 23c: extended bonds & molecular geometry ----
  {
    term: "VSEPR Theory",
    definition:
      "Valence-Shell Electron-Pair Repulsion: a model predicting molecular shape by arranging bonding pairs and lone pairs around a central atom so they are as far apart as possible.",
    category: "bond",
  },
  {
    term: "Lone Pair",
    definition:
      "A pair of valence electrons on an atom that are not shared in a bond. Lone pairs occupy more space than bonding pairs and bend the molecular geometry.",
    category: "bond",
  },
  {
    term: "Bond Angle",
    definition:
      "The angle between two bonds sharing a common atom (e.g. 109.5° in methane, 104.5° in water). Determined by VSEPR and lone-pair repulsion.",
    category: "bond",
  },
  {
    term: "Steric Number",
    definition:
      "The number of atoms bonded to a central atom plus its lone pairs. Sets the electron-domain geometry: 4 = tetrahedral, 3 = trigonal planar, 2 = linear.",
    category: "bond",
  },
  {
    term: "sp Hybridization",
    definition:
      "Mixing of one s and one p orbital to form two linear hybrid orbitals at 180° (e.g. the carbons in acetylene, C₂H₂, or in CO₂).",
    category: "bond",
  },
  {
    term: "sp² Hybridization",
    definition:
      "Mixing of one s and two p orbitals to form three trigonal-planar hybrid orbitals at 120° (e.g. ethene, benzene carbons). Leaves one unhybridised p orbital for π bonding.",
    category: "bond",
  },
  {
    term: "sp³ Hybridization",
    definition:
      "Mixing of one s and three p orbitals to form four tetrahedral hybrid orbitals at 109.5° (e.g. methane, ammonia, water).",
    category: "bond",
  },
  {
    term: "Network Covalent",
    definition:
      "Describes a solid in which atoms are held together throughout the entire crystal by continuous covalent bonds, rather than as discrete molecules. Examples: diamond, quartz.",
    category: "bond",
  },
  {
    term: "Giant Covalent Structure",
    definition:
      "Synonym for a network covalent solid — a vast lattice of covalently bonded atoms with extremely high melting points and hardness (e.g. diamond, graphite, silicon dioxide).",
    category: "bond",
  },
  {
    term: "Bond Order",
    definition:
      "The number of chemical bonds between a pair of atoms: 1 for a single bond, 2 for a double, 3 for a triple. Higher bond order means a shorter, stronger bond.",
    category: "bond",
  },

  // ---- Task 23c: extended reactions, yields & gas laws ----
  {
    term: "Theoretical Yield",
    definition:
      "The maximum amount of product that could possibly form from the given reactants, calculated from the balanced equation assuming perfect conversion.",
    category: "reaction",
  },
  {
    term: "Actual Yield",
    definition:
      "The amount of product actually obtained from a reaction in practice. Usually less than the theoretical yield due to loss, side reactions, or incomplete conversion.",
    category: "reaction",
  },
  {
    term: "Molar Volume",
    definition:
      "The volume occupied by one mole of a gas. At standard temperature and pressure (STP) any ideal gas occupies 22.4 L.",
    category: "reaction",
  },
  {
    term: "Avogadro's Law",
    definition:
      "At constant temperature and pressure, equal volumes of gases contain equal numbers of molecules. Doubling the moles of gas doubles its volume.",
    category: "reaction",
  },
  {
    term: "Irreversible Reaction",
    definition:
      "A reaction that proceeds in only one direction — reactants form products and cannot reform. Goes to completion (e.g. combustion, neutralisation of a strong acid with a strong base).",
    category: "reaction",
  },
  {
    term: "Homogeneous Equilibrium",
    definition:
      "An equilibrium in which all reactants and products are in the same phase (e.g. all gases, or all aqueous). Every species appears in the equilibrium expression.",
    category: "reaction",
  },
  {
    term: "Heterogeneous Equilibrium",
    definition:
      "An equilibrium involving species in more than one phase (e.g. a solid decomposing into a gas). Pure solids and liquids are omitted from the equilibrium expression.",
    category: "reaction",
  },
  {
    term: "Acid-Base Indicator",
    definition:
      "A substance (often a weak acid or base) that changes colour depending on pH, used to mark the endpoint of a titration (e.g. phenolphthalein, litmus, methyl orange).",
    category: "reaction",
  },

  // ---- Task 23c: extended physical properties ----
  {
    term: "Atomic Mass",
    definition:
      "The weighted average mass of an element's naturally occurring isotopes, in atomic mass units. Shown on the periodic table beneath each element's symbol.",
    category: "property",
  },
  {
    term: "Standard Reduction Potential",
    definition:
      "The voltage measured when a half-cell is connected to the standard hydrogen electrode under standard conditions (E°). More positive values mean a stronger oxidising agent.",
    category: "property",
  },
  {
    term: "Viscosity",
    definition:
      "A fluid's resistance to flow — how 'thick' or 'sticky' it is. Honey has higher viscosity than water; viscosity decreases as temperature rises.",
    category: "property",
  },
  {
    term: "Surface Tension",
    definition:
      "The elastic-like force at a liquid's surface caused by cohesive forces between molecules. Lets water striders walk on water and lets droplets form beads.",
    category: "property",
  },

  // ---- Task 23c: extended phase behaviour ----
  {
    term: "Critical Point",
    definition:
      "The temperature and pressure above which a substance cannot be liquefied no matter how much pressure is applied. Beyond it lies the supercritical fluid region.",
    category: "state",
  },
  {
    term: "Triple Point",
    definition:
      "The unique temperature and pressure at which all three phases — solid, liquid, and gas — of a substance coexist in equilibrium (e.g. water's triple point: 0.01 °C, 611 Pa).",
    category: "state",
  },

  // ---- Task 25d: atom (subatomic particles, quantum mechanics, spectral series, nuclear chemistry, radioactivity) ----
  {
    term: "Quark",
    definition:
      "A fundamental subatomic particle that makes up protons and neutrons. Six 'flavours' exist: up, down, charm, strange, top, bottom. Protons = up-up-down, neutrons = up-down-down.",
    category: "atom",
  },
  {
    term: "Lepton",
    definition:
      "A fundamental particle that does NOT feel the strong nuclear force. The electron, muon, tau, and their neutrinos are leptons.",
    category: "atom",
  },
  {
    term: "Neutrino",
    definition:
      "A near-massless, neutral lepton emitted in beta decay. Billions pass through your body every second; they almost never interact.",
    category: "atom",
  },
  {
    term: "Positron",
    definition:
      "The antiparticle of the electron — same mass but positive charge. Emitted in β⁺ decay and used in PET medical scans.",
    category: "atom",
  },
  {
    term: "Wavefunction",
    definition:
      "A mathematical function (Ψ) describing a particle's quantum state. Its squared magnitude |Ψ|² gives the probability of finding the particle at a given location.",
    category: "atom",
  },
  {
    term: "Quantum Tunneling",
    definition:
      "A quantum effect where a particle passes through an energy barrier it classically could not cross. Powers nuclear fusion in the Sun and is exploited by scanning tunneling microscopes.",
    category: "atom",
  },
  {
    term: "Schrödinger Equation",
    definition:
      "The wave equation of non-relativistic quantum mechanics. Solving it for an atom gives the allowed electron energies and orbitals.",
    category: "atom",
  },
  {
    term: "Paschen Series",
    definition:
      "A set of hydrogen spectral lines in the infrared, produced when an electron drops to the n = 3 energy level.",
    category: "atom",
  },
  {
    term: "Brackett Series",
    definition:
      "A set of hydrogen spectral lines in the far infrared, produced when an electron falls to the n = 4 energy level.",
    category: "atom",
  },
  {
    term: "Pfund Series",
    definition:
      "A set of hydrogen spectral lines in the far infrared, produced when an electron falls to the n = 5 energy level.",
    category: "atom",
  },
  {
    term: "Rydberg Constant",
    definition:
      "A fundamental constant (R∞ ≈ 1.097×10⁷ m⁻¹) that appears in the formula for the wavelengths of hydrogen's spectral lines.",
    category: "atom",
  },
  {
    term: "Spectroscopy",
    definition:
      "The study of how matter interacts with electromagnetic radiation across the spectrum — used to identify elements, study molecular structure, and measure concentrations.",
    category: "atom",
  },
  {
    term: "Absorption Spectrum",
    definition:
      "A spectrum of light that has passed through a sample, showing dark lines where atoms or molecules absorbed specific wavelengths. The complement of an emission spectrum.",
    category: "atom",
  },
  {
    term: "Critical Mass",
    definition:
      "The minimum mass of fissile material (e.g. U-235 or Pu-239) needed to sustain a nuclear chain reaction. Below it, too many neutrons escape to keep the reaction going.",
    category: "atom",
  },
  {
    term: "Chain Reaction",
    definition:
      "A self-sustaining nuclear process in which one fission event releases neutrons that trigger further fission events. Controlled in reactors; uncontrolled in weapons.",
    category: "atom",
  },
  {
    term: "Nuclear Moderator",
    definition:
      "A material (e.g. light water, heavy water, graphite) that slows fast neutrons so they are more likely to cause fission of U-235 in a reactor.",
    category: "atom",
  },
  {
    term: "Control Rod",
    definition:
      "A rod made of neutron-absorbing material (cadmium, boron, hafnium, gadolinium) inserted into a reactor to absorb neutrons and regulate the fission rate.",
    category: "atom",
  },
  {
    term: "Mass Defect",
    definition:
      "The difference between the mass of an atomic nucleus and the sum of its individual protons and neutrons. The 'missing' mass was converted into binding energy via E = mc².",
    category: "atom",
  },
  {
    term: "Nuclear Binding Energy",
    definition:
      "The energy that holds protons and neutrons together in a nucleus — equal to the mass defect times c². Iron-56 has the highest binding energy per nucleon, making it the most stable nucleus.",
    category: "atom",
  },
  {
    term: "Mass-Energy Equivalence",
    definition:
      "Einstein's principle E = mc²: mass and energy are interchangeable. Tiny amounts of mass release enormous energy in nuclear reactions.",
    category: "atom",
  },
  {
    term: "Decay Constant",
    definition:
      "The probability per unit time that a radioactive nucleus will decay (symbol λ). Related to half-life by t½ = ln(2)/λ.",
    category: "atom",
  },
  {
    term: "Daughter Nuclide",
    definition:
      "The new, more stable nucleus produced when a radioactive 'parent' nuclide decays. Lead-206 is the daughter of uranium-238 after the full decay chain.",
    category: "atom",
  },
  {
    term: "Parent Nuclide",
    definition:
      "The original radioactive nucleus that decays into one or more daughter nuclides. Uranium-238 is the parent of the radium decay chain.",
    category: "atom",
  },
  {
    term: "Transmutation",
    definition:
      "The conversion of one element into another by changing the number of protons in the nucleus — achieved by radioactive decay or by bombarding nuclei with particles.",
    category: "atom",
  },
  {
    term: "Alpha Particle",
    definition:
      "A helium-4 nucleus (2 protons + 2 neutrons) emitted in α decay. Heavy, doubly charged, and easily stopped by a sheet of paper.",
    category: "atom",
  },
  {
    term: "Beta Particle",
    definition:
      "A high-energy electron (β⁻) or positron (β⁺) emitted in beta decay. More penetrating than an α particle but stopped by a few millimetres of aluminium.",
    category: "atom",
  },
  {
    term: "Gamma Ray",
    definition:
      "Very high-energy electromagnetic radiation emitted from an excited nucleus. Highly penetrating — requires thick lead or concrete shielding.",
    category: "atom",
  },
  {
    term: "Positron Emission",
    definition:
      "A type of β⁺ decay in which a proton in the nucleus converts to a neutron, ejecting a positron and a neutrino. Used in PET medical imaging (e.g. F-18 FDG tracer).",
    category: "atom",
  },
  {
    term: "Electron Capture",
    definition:
      "A decay mode where the nucleus captures one of its own inner-shell electrons, converting a proton into a neutron and emitting a neutrino.",
    category: "atom",
  },
  {
    term: "Ionizing Radiation",
    definition:
      "Radiation carrying enough energy to remove electrons from atoms, creating ions. Includes α, β, γ rays, X-rays, and UV — can damage biological tissue and DNA.",
    category: "atom",
  },

  // ---- Task 25d: bond (VSEPR shapes, molecular geometry, crystal lattice types) ----
  {
    term: "Linear Geometry",
    definition:
      "A molecular shape with two atoms bonded at 180°. Examples: CO₂, BeCl₂, and any sp-hybridised central atom with two electron domains.",
    category: "bond",
  },
  {
    term: "Bent Geometry",
    definition:
      "A molecular shape with three atoms forming an angle less than 180°, due to lone pairs on the central atom. Examples: H₂O (104.5°), O₃.",
    category: "bond",
  },
  {
    term: "Trigonal Planar",
    definition:
      "A flat molecular shape with three atoms around a central atom at 120° angles (steric number 3, no lone pairs). Example: BF₃.",
    category: "bond",
  },
  {
    term: "Trigonal Pyramidal",
    definition:
      "A pyramid-shaped molecule with three bonded atoms and one lone pair on the central atom (steric number 4). Example: NH₃ (~107° bond angle).",
    category: "bond",
  },
  {
    term: "Tetrahedral Geometry",
    definition:
      "A 3D molecular shape with four atoms around a central atom at 109.5° angles (steric number 4, no lone pairs). Example: CH₄.",
    category: "bond",
  },
  {
    term: "Trigonal Bipyramidal",
    definition:
      "A molecular shape with five atoms around a central atom — two axial (180° apart) and three equatorial (120° apart, 90° to the axial). Example: PCl₅.",
    category: "bond",
  },
  {
    term: "Octahedral Geometry",
    definition:
      "A molecular shape with six atoms around a central atom at 90° angles (steric number 6, no lone pairs). Example: SF₆.",
    category: "bond",
  },
  {
    term: "Square Planar",
    definition:
      "A flat molecular shape with four atoms in a square around a central atom and two lone pairs (octahedral electron geometry). Example: XeF₄.",
    category: "bond",
  },
  {
    term: "See-saw Geometry",
    definition:
      "A molecular shape with four bonded atoms and one lone pair on a central atom derived from trigonal-bipyramidal electron geometry. Example: SF₄.",
    category: "bond",
  },
  {
    term: "T-shaped Geometry",
    definition:
      "A molecular shape with three bonded atoms and two lone pairs on a central atom derived from trigonal-bipyramidal electron geometry. Example: ClF₃.",
    category: "bond",
  },
  {
    term: "Crystal Lattice",
    definition:
      "The regular 3D repeating arrangement of atoms, ions, or molecules in a crystalline solid. Each lattice point has an identical environment.",
    category: "bond",
  },
  {
    term: "Unit Cell",
    definition:
      "The smallest repeating building block of a crystal lattice. Stacking unit cells in 3D rebuilds the entire crystal.",
    category: "bond",
  },
  {
    term: "Coordination Number",
    definition:
      "The number of nearest neighbours surrounding an atom or ion in a crystal lattice. Na⁺ in NaCl has coordination number 6.",
    category: "bond",
  },
  {
    term: "Packing Efficiency",
    definition:
      "The fraction of crystal volume actually occupied by atoms (not empty space). FCC and HCP achieve 74% — the theoretical maximum for equal spheres.",
    category: "bond",
  },
  {
    term: "Body-Centered Cubic",
    definition:
      "A crystal structure with one atom at each corner of a cube and one atom in the centre. Packing efficiency 68%. Adopted by Fe (α), Cr, W.",
    category: "bond",
  },
  {
    term: "Face-Centered Cubic",
    definition:
      "A crystal structure with one atom at each cube corner and one in the centre of each face — also called cubic close-packed. Packing efficiency 74%. Adopted by Cu, Al, Au, γ-Fe.",
    category: "bond",
  },
  {
    term: "Hexagonal Close-Packed",
    definition:
      "A crystal structure with atoms stacked in alternating ABAB layers in a hexagonal pattern. Packing efficiency 74%. Adopted by Mg, Zn, Ti (α).",
    category: "bond",
  },
  {
    term: "Simple Cubic",
    definition:
      "A crystal structure with one atom at each cube corner and nothing inside — only 52% packing efficiency. Rare; only polonium adopts it at room temperature.",
    category: "bond",
  },
  {
    term: "Lattice Energy",
    definition:
      "The energy released when gaseous ions come together to form one mole of an ionic solid. Higher for smaller, more highly charged ions — NaCl ≈ 787 kJ/mol.",
    category: "bond",
  },
  {
    term: "Bravais Lattice",
    definition:
      "Any of the 14 distinct 3D lattice types (cubic, tetragonal, orthorhombic, monoclinic, triclinic, hexagonal, rhombohedral) that can tile space periodically.",
    category: "bond",
  },
  {
    term: "Crystal Defect",
    definition:
      "Any imperfection in a crystal's regular lattice — missing atoms (vacancies), extra atoms (interstitials), or displaced atoms (dislocations). Defects give solids many real-world properties.",
    category: "bond",
  },
  {
    term: "Point Defect",
    definition:
      "A crystal defect at a single lattice site — a vacancy (missing atom), an interstitial (extra atom squeezed in), or a substitution (wrong atom). Many give crystals their colour.",
    category: "bond",
  },

  // ---- Task 25d: reaction (every reaction type, rate law, kinetics) ----
  {
    term: "Single Displacement Reaction",
    definition:
      "A reaction where one element takes the place of another in a compound: A + BC → AC + B. Example: Zn + CuSO₄ → ZnSO₄ + Cu.",
    category: "reaction",
  },
  {
    term: "Double Displacement Reaction",
    definition:
      "A reaction where two compounds swap partners: AB + CD → AD + CB. Often produces a precipitate, gas, or water. Example: AgNO₃ + NaCl → AgCl↓ + NaNO₃.",
    category: "reaction",
  },
  {
    term: "Neutralization Reaction",
    definition:
      "An acid-base reaction that produces a salt and water: acid + base → salt + water. Example: HCl + NaOH → NaCl + H₂O.",
    category: "reaction",
  },
  {
    term: "Precipitation Reaction",
    definition:
      "A double-displacement reaction that forms an insoluble solid (precipitate) when two aqueous solutions are mixed. Example: mixing Pb(NO₃)₂ and KI gives yellow PbI₂.",
    category: "reaction",
  },
  {
    term: "Disproportionation",
    definition:
      "A redox reaction where the same element is both oxidised and reduced. Example: 2 Cu⁺ → Cu²⁺ + Cu (in solution).",
    category: "reaction",
  },
  {
    term: "Hydrolysis",
    definition:
      "A reaction in which water splits a molecule, with H joining one fragment and OH the other. Salts of weak acids or bases hydrolyse to give non-neutral solutions.",
    category: "reaction",
  },
  {
    term: "Substitution Reaction",
    definition:
      "An organic reaction in which one atom or group is replaced by another. Example: CH₄ + Cl₂ → CH₃Cl + HCl (in UV light).",
    category: "reaction",
  },
  {
    term: "Addition Reaction",
    definition:
      "An organic reaction in which two molecules combine to form one, often across a double or triple bond. Example: ethene + Br₂ → 1,2-dibromoethane.",
    category: "reaction",
  },
  {
    term: "Elimination Reaction",
    definition:
      "An organic reaction in which a small molecule (e.g. H₂O or HCl) is removed from a larger one, forming a double bond. Example: ethanol → ethene + H₂O (dehydration).",
    category: "reaction",
  },
  {
    term: "Condensation Reaction",
    definition:
      "A reaction in which two molecules join, releasing a small molecule such as water. Builds esters, amides, peptides, and polyesters.",
    category: "reaction",
  },
  {
    term: "Esterification",
    definition:
      "A condensation reaction between a carboxylic acid and an alcohol that forms an ester + water, usually catalysed by acid. RCOOH + R'OH → RCOOR' + H₂O.",
    category: "reaction",
  },
  {
    term: "Polymerization",
    definition:
      "A reaction that joins many small monomer molecules into a long polymer chain — by addition (no by-product) or condensation (releasing water).",
    category: "reaction",
  },
  {
    term: "Fermentation",
    definition:
      "An anaerobic biochemical reaction in which yeast or bacteria convert sugars into ethanol and CO₂ (or lactic acid). C₆H₁₂O₆ → 2 C₂H₅OH + 2 CO₂.",
    category: "reaction",
  },
  {
    term: "Rate Law",
    definition:
      "An equation linking reaction rate to reactant concentrations: rate = k[A]ᵐ[B]ⁿ. The exponents (m, n) are the orders of reaction with respect to each reactant.",
    category: "reaction",
  },
  {
    term: "Order of Reaction",
    definition:
      "The power to which a reactant's concentration is raised in the rate law — or the sum of all powers for overall order. Order must be found experimentally, NOT from the balanced equation.",
    category: "reaction",
  },
  {
    term: "Arrhenius Equation",
    definition:
      "k = A·e^(−Eₐ/RT) — links the rate constant k to activation energy Eₐ, temperature T, and a frequency factor A. Higher T → faster rate.",
    category: "reaction",
  },
  {
    term: "Activation Energy",
    definition:
      "The minimum energy reactant molecules need to collide and form products (Eₐ). Catalysts lower it, speeding up the reaction without being consumed.",
    category: "reaction",
  },
  {
    term: "Adsorption",
    definition:
      "The adhesion of molecules to a solid surface (e.g. gases on activated charcoal or a catalyst). Distinct from absorption, where molecules enter the bulk.",
    category: "reaction",
  },
  {
    term: "Desorption",
    definition:
      "The release of adsorbed molecules from a surface — the reverse of adsorption and often the final step in heterogeneous catalysis.",
    category: "reaction",
  },
  {
    term: "Autocatalysis",
    definition:
      "A reaction where one of the products catalyses the reaction itself, so the rate accelerates over time. Example: Mn²⁺ catalyses the MnO₄⁻ + oxalate reaction.",
    category: "reaction",
  },
  {
    term: "Inhibition",
    definition:
      "The slowing of a reaction by an inhibitor — a substance that binds a catalyst or reactant and reduces its activity, like drugs blocking enzymes.",
    category: "reaction",
  },
  {
    term: "Rate-Determining Step",
    definition:
      "The slowest elementary step in a multi-step reaction mechanism — it limits the overall rate, like the narrowest section of a pipe limits flow.",
    category: "reaction",
  },

  // ---- Task 25d: property (periodic trends, physical properties, colligative properties) ----
  {
    term: "Metallic Character",
    definition:
      "How readily an atom loses electrons to form cations. Increases down a group and decreases across a period — highest at the bottom-left (Fr), lowest at top-right (F).",
    category: "property",
  },
  {
    term: "Malleability",
    definition:
      "A metal's ability to be hammered or rolled into thin sheets without breaking. Gold is the most malleable — beaten into leaf only atoms thick.",
    category: "property",
  },
  {
    term: "Ductility",
    definition:
      "A metal's ability to be drawn into a wire without breaking. Copper's high ductility makes it ideal for electrical wiring.",
    category: "property",
  },
  {
    term: "Hardness",
    definition:
      "A material's resistance to scratching or indentation. Diamond is the hardest natural substance (10 on the Mohs scale); talc is the softest (1).",
    category: "property",
  },
  {
    term: "Tensile Strength",
    definition:
      "The maximum stress a material can withstand while being stretched before breaking. Carbon-fibre and steel have very high tensile strength.",
    category: "property",
  },
  {
    term: "Brittleness",
    definition:
      "A tendency to crack or shatter with little deformation when stressed. Ionic solids and glass are brittle — opposite of ductile metals.",
    category: "property",
  },
  {
    term: "Electrical Conductivity",
    definition:
      "A material's ability to conduct electric current. Metals conduct well (delocalised electrons); insulators (rubber, glass) conduct poorly; semiconductors are in between.",
    category: "property",
  },
  {
    term: "Thermal Conductivity",
    definition:
      "A material's ability to conduct heat. Silver and copper are excellent thermal conductors; air, foam, and asbestos are excellent insulators.",
    category: "property",
  },
  {
    term: "Resistivity",
    definition:
      "The inverse of conductivity — an intrinsic measure of how strongly a material opposes electric current. Unit: ohm-metres (Ω·m).",
    category: "property",
  },
  {
    term: "Density",
    definition:
      "Mass per unit volume (ρ = m/V, often g/cm³). Osmium (22.6 g/cm³) and iridium are the densest elements; hydrogen gas is the least dense.",
    category: "property",
  },
  {
    term: "Solubility",
    definition:
      "The maximum amount of a solute that dissolves in a given amount of solvent at a specific temperature — usually given in g/100 g of water.",
    category: "property",
  },
  {
    term: "Miscibility",
    definition:
      "The ability of two liquids to mix in all proportions to form a single homogeneous solution. Water and ethanol are miscible; water and oil are immiscible.",
    category: "property",
  },
  {
    term: "Luster",
    definition:
      "The way a metal's surface reflects light, giving a shiny metallic appearance. Caused by delocalised electrons interacting with light.",
    category: "property",
  },
  {
    term: "Refractive Index",
    definition:
      "A measure of how much light slows down (and bends) when entering a material. Diamond's high value (2.42) gives it the famous 'sparkle'.",
    category: "property",
  },
  {
    term: "Colligative Properties",
    definition:
      "Solution properties that depend on the NUMBER of dissolved solute particles — not their identity. Four main ones: vapour pressure lowering, boiling-point elevation, freezing-point depression, osmotic pressure.",
    category: "property",
  },
  {
    term: "Boiling Point Elevation",
    definition:
      "A colligative property: dissolving a non-volatile solute raises a solvent's boiling point. ΔT_b = i·K_b·m (m = molality). Why salt water boils hotter than fresh.",
    category: "property",
  },
  {
    term: "Freezing Point Depression",
    definition:
      "A colligative property: dissolving a solute lowers a solvent's freezing point. ΔT_f = i·K_f·m. Why salt melts ice on roads and antifreeze protects car engines.",
    category: "property",
  },
  {
    term: "Osmotic Pressure",
    definition:
      "A colligative property: the pressure needed to stop solvent flowing through a semipermeable membrane into a solution. π = iMRT. Drives water movement in cells.",
    category: "property",
  },
  {
    term: "Vapor Pressure Lowering",
    definition:
      "A colligative property: dissolving a non-volatile solute lowers the solvent's vapour pressure — fewer solvent molecules can escape to the gas phase.",
    category: "property",
  },
  {
    term: "Raoult's Law",
    definition:
      "The vapour pressure of a solvent above a solution equals the mole fraction of the solvent times the vapour pressure of the pure solvent: P = X·P°.",
    category: "property",
  },

  // ---- Task 25d: state (phase transitions, phase diagrams, exotic states, solids) ----
  {
    term: "Melting",
    definition:
      "The phase transition from solid to liquid as heat overcomes intermolecular forces. Occurs at the melting point (same as the freezing point).",
    category: "state",
  },
  {
    term: "Freezing",
    definition:
      "The phase transition from liquid to solid as molecules lose kinetic energy and lock into a fixed lattice. Releases latent heat.",
    category: "state",
  },
  {
    term: "Vaporization",
    definition:
      "The phase transition from liquid to gas — includes evaporation (surface only) and boiling (throughout the liquid). Absorbs latent heat.",
    category: "state",
  },
  {
    term: "Condensation",
    definition:
      "The phase transition from gas to liquid as molecules lose kinetic energy. Forms clouds, dew, and the droplets on a cold glass.",
    category: "state",
  },
  {
    term: "Evaporation",
    definition:
      "Vaporization that happens only at a liquid's surface at temperatures below boiling, as the fastest molecules escape. Cools the remaining liquid.",
    category: "state",
  },
  {
    term: "Boiling",
    definition:
      "Vaporization throughout a liquid when vapour pressure equals external pressure. The boiling point depends on pressure (lower at high altitude).",
    category: "state",
  },
  {
    term: "Ionization",
    definition:
      "The process of removing (or adding) one or more electrons from an atom or molecule to form ions. Caused by heat, light, radiation, or collision.",
    category: "state",
  },
  {
    term: "Phase Diagram",
    definition:
      "A pressure-vs-temperature graph showing the conditions under which each phase (solid, liquid, gas) of a substance is stable, plus the phase boundaries between them.",
    category: "state",
  },
  {
    term: "Bose-Einstein Condensate",
    definition:
      "A fifth state of matter formed near absolute zero (≈ 0 K), where atoms behave as a single quantum 'super-atom'. Predicted 1924, first made 1995.",
    category: "state",
  },
  {
    term: "Amorphous Solid",
    definition:
      "A solid with no long-range ordered structure — like glass, plastic, and gels. Often called 'supercooled liquids' because they slowly flow over time.",
    category: "state",
  },
  {
    term: "Crystalline Solid",
    definition:
      "A solid whose atoms, ions, or molecules are arranged in a regular repeating 3D lattice. Includes all metals, salts like NaCl, and minerals like quartz.",
    category: "state",
  },
  {
    term: "Polymorph",
    definition:
      "One of several different crystal structures that the same chemical substance can adopt. Carbon's polymorphs include diamond, graphite, and graphene; calcium carbonate's include calcite and aragonite.",
    category: "state",
  },
  {
    term: "Phase (Matter)",
    definition:
      "A region of matter with uniform physical and chemical properties — solid, liquid, gas, plasma, etc. Phases are separated by phase boundaries.",
    category: "state",
  },
  {
    term: "Phase Transition",
    definition:
      "A change from one phase to another (melting, boiling, sublimation, etc.) triggered by a change in temperature, pressure, or both.",
    category: "state",
  },
];

export function searchGlossary(query: string): GlossaryEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return GLOSSARY;
  return GLOSSARY.filter(
    (e) =>
      e.term.toLowerCase().includes(q) || e.definition.toLowerCase().includes(q)
  );
}

export default GLOSSARY;
