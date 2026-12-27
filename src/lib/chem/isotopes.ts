// Isotope data for selected elements (the most educationally useful ones).
// massNumber = protons + neutrons; abundance = % natural occurrence; stable = boolean;
// halfLife + decayMode for unstable isotopes.

export interface Isotope {
  z: number;
  symbol: string;
  massNumber: number;
  abundance: number; // % (0-100), 0 for synthetic/trace
  stable: boolean;
  halfLife?: string;
  decay?: string;
  note?: string;
}

export const ISOTOPES: Isotope[] = [
  // Hydrogen
  { z: 1, symbol: "H", massNumber: 1, abundance: 99.98, stable: true, note: "Protium — the most common atom in the universe." },
  { z: 1, symbol: "H", massNumber: 2, abundance: 0.02, stable: true, note: "Deuterium — used in heavy water for nuclear reactors." },
  { z: 1, symbol: "H", massNumber: 3, abundance: 0, stable: false, halfLife: "12.3 years", decay: "β⁻", note: "Tritium — radioactive, used in glow-in-the-dark signs." },
  // Carbon
  { z: 6, symbol: "C", massNumber: 12, abundance: 98.9, stable: true, note: "The basis of the atomic mass unit." },
  { z: 6, symbol: "C", massNumber: 13, abundance: 1.1, stable: true, note: "Used in NMR spectroscopy." },
  { z: 6, symbol: "C", massNumber: 14, abundance: 0, stable: false, halfLife: "5,730 years", decay: "β⁻", note: "Radiocarbon dating of fossils and artefacts." },
  // Nitrogen
  { z: 7, symbol: "N", massNumber: 14, abundance: 99.6, stable: true },
  { z: 7, symbol: "N", massNumber: 15, abundance: 0.4, stable: true },
  // Oxygen
  { z: 8, symbol: "O", massNumber: 16, abundance: 99.76, stable: true },
  { z: 8, symbol: "O", massNumber: 17, abundance: 0.04, stable: true },
  { z: 8, symbol: "O", massNumber: 18, abundance: 0.20, stable: true, note: "Used in paleoclimate studies." },
  // Uranium
  { z: 92, symbol: "U", massNumber: 234, abundance: 0.005, stable: false, halfLife: "245,500 years", decay: "α" },
  { z: 92, symbol: "U", massNumber: 235, abundance: 0.72, stable: false, halfLife: "703.8 million years", decay: "α", note: "Fissile — fuels nuclear reactors." },
  { z: 92, symbol: "U", massNumber: 238, abundance: 99.27, stable: false, halfLife: "4.47 billion years", decay: "α", note: "Most abundant uranium isotope." },
  // Iron
  { z: 26, symbol: "Fe", massNumber: 54, abundance: 5.8, stable: true },
  { z: 26, symbol: "Fe", massNumber: 56, abundance: 91.7, stable: true, note: "The most abundant isotope of the most stable element." },
  { z: 26, symbol: "Fe", massNumber: 57, abundance: 2.2, stable: true },
  { z: 26, symbol: "Fe", massNumber: 58, abundance: 0.3, stable: true },
  // Sodium
  { z: 11, symbol: "Na", massNumber: 23, abundance: 100, stable: true },
  { z: 11, symbol: "Na", massNumber: 22, abundance: 0, stable: false, halfLife: "2.6 years", decay: "β⁺", note: "Used in PET scans." },
  // Chlorine
  { z: 17, symbol: "Cl", massNumber: 35, abundance: 75.8, stable: true },
  { z: 17, symbol: "Cl", massNumber: 37, abundance: 24.2, stable: true },
  { z: 17, symbol: "Cl", massNumber: 36, abundance: 0, stable: false, halfLife: "301,000 years", decay: "β⁻", note: "Used to date groundwater." },
  // Potassium
  { z: 19, symbol: "K", massNumber: 39, abundance: 93.3, stable: true },
  { z: 19, symbol: "K", massNumber: 40, abundance: 0.01, stable: false, halfLife: "1.25 billion years", decay: "β⁻/β⁺", note: "Used in potassium-argon dating of rocks." },
  { z: 19, symbol: "K", massNumber: 41, abundance: 6.7, stable: true },
  // Iodine
  { z: 53, symbol: "I", massNumber: 127, abundance: 100, stable: true },
  { z: 53, symbol: "I", massNumber: 131, abundance: 0, stable: false, halfLife: "8.0 days", decay: "β⁻", note: "Used to treat thyroid disorders." },
  // Cobalt
  { z: 27, symbol: "Co", massNumber: 59, abundance: 100, stable: true },
  { z: 27, symbol: "Co", massNumber: 60, abundance: 0, stable: false, halfLife: "5.3 years", decay: "β⁻", note: "Used in radiotherapy for cancer." },
  // Helium
  { z: 2, symbol: "He", massNumber: 3, abundance: 0.0001, stable: true, note: "Rare — potential future fusion fuel." },
  { z: 2, symbol: "He", massNumber: 4, abundance: 99.9999, stable: true, note: "The product of alpha decay." },
  // Lead
  { z: 82, symbol: "Pb", massNumber: 204, abundance: 1.4, stable: true },
  { z: 82, symbol: "Pb", massNumber: 206, abundance: 24.1, stable: true, note: "End of the uranium-238 decay chain." },
  { z: 82, symbol: "Pb", massNumber: 207, abundance: 22.1, stable: true },
  { z: 82, symbol: "Pb", massNumber: 208, abundance: 52.4, stable: true, note: "End of the thorium-232 decay chain." },
  // Magnesium
  { z: 12, symbol: "Mg", massNumber: 24, abundance: 78.9, stable: true, note: "Most abundant Mg isotope — key component of chlorophyll." },
  { z: 12, symbol: "Mg", massNumber: 25, abundance: 10.0, stable: true, note: "Used in NMR spectroscopy." },
  { z: 12, symbol: "Mg", massNumber: 26, abundance: 11.1, stable: true },
  // Silicon
  { z: 14, symbol: "Si", massNumber: 28, abundance: 92.2, stable: true, note: "Dominant isotope of the semiconductor industry." },
  { z: 14, symbol: "Si", massNumber: 29, abundance: 4.7, stable: true, note: "Used in NMR (spin ½)." },
  { z: 14, symbol: "Si", massNumber: 30, abundance: 3.1, stable: true },
  // Sulfur
  { z: 16, symbol: "S", massNumber: 32, abundance: 95.0, stable: true, note: "The dominant sulfur isotope in biology." },
  { z: 16, symbol: "S", massNumber: 33, abundance: 0.76, stable: true, note: "Spin ½ — used in NMR." },
  { z: 16, symbol: "S", massNumber: 34, abundance: 4.2, stable: true },
  { z: 16, symbol: "S", massNumber: 36, abundance: 0.02, stable: true },
  // Calcium
  { z: 20, symbol: "Ca", massNumber: 40, abundance: 96.9, stable: true, note: "Most abundant Ca isotope in bones and shells." },
  { z: 20, symbol: "Ca", massNumber: 42, abundance: 0.65, stable: true },
  { z: 20, symbol: "Ca", massNumber: 44, abundance: 2.1, stable: true },
  // Titanium
  { z: 22, symbol: "Ti", massNumber: 46, abundance: 8.2, stable: true },
  { z: 22, symbol: "Ti", massNumber: 47, abundance: 7.4, stable: true },
  { z: 22, symbol: "Ti", massNumber: 48, abundance: 73.7, stable: true, note: "Most abundant Ti isotope — strong, light aerospace metal." },
  { z: 22, symbol: "Ti", massNumber: 49, abundance: 5.4, stable: true },
  { z: 22, symbol: "Ti", massNumber: 50, abundance: 5.2, stable: true },
  // Zinc
  { z: 30, symbol: "Zn", massNumber: 64, abundance: 48.6, stable: true, note: "Most abundant Zn isotope — essential trace element." },
  { z: 30, symbol: "Zn", massNumber: 66, abundance: 27.9, stable: true },
  { z: 30, symbol: "Zn", massNumber: 67, abundance: 4.1, stable: true, note: "Spin ½ — used in NMR." },
  { z: 30, symbol: "Zn", massNumber: 68, abundance: 18.8, stable: true },
  // Strontium
  { z: 38, symbol: "Sr", massNumber: 86, abundance: 9.9, stable: true },
  { z: 38, symbol: "Sr", massNumber: 87, abundance: 7.0, stable: true },
  { z: 38, symbol: "Sr", massNumber: 88, abundance: 82.6, stable: true, note: "Most abundant Sr isotope." },
  { z: 38, symbol: "Sr", massNumber: 90, abundance: 0, stable: false, halfLife: "28.8 years", decay: "β⁻", note: "Sr-90 fallout isotope." },
  // Plutonium
  { z: 94, symbol: "Pu", massNumber: 238, abundance: 0, stable: false, halfLife: "87.7 years", decay: "α", note: "RTG power source." },
  { z: 94, symbol: "Pu", massNumber: 239, abundance: 0, stable: false, halfLife: "24,100 years", decay: "α", note: "Fissile — weapons & reactors." },
  { z: 94, symbol: "Pu", massNumber: 240, abundance: 0, stable: false, halfLife: "6,560 years", decay: "α" },
  // Argon
  { z: 18, symbol: "Ar", massNumber: 36, abundance: 0.34, stable: true },
  { z: 18, symbol: "Ar", massNumber: 38, abundance: 0.06, stable: true },
  { z: 18, symbol: "Ar", massNumber: 40, abundance: 99.6, stable: true, note: "Most abundant Ar isotope — produced by decay of K-40 in rocks." },
  // Vanadium
  { z: 23, symbol: "V", massNumber: 50, abundance: 0.25, stable: true, note: "Trace primordial radioisotope — extremely long half-life (>10¹⁷ years)." },
  { z: 23, symbol: "V", massNumber: 51, abundance: 99.75, stable: true },
  // Chromium
  { z: 24, symbol: "Cr", massNumber: 50, abundance: 4.3, stable: true },
  { z: 24, symbol: "Cr", massNumber: 52, abundance: 83.8, stable: true, note: "Most abundant Cr isotope — gives stainless steel its shine." },
  { z: 24, symbol: "Cr", massNumber: 53, abundance: 9.5, stable: true },
  { z: 24, symbol: "Cr", massNumber: 54, abundance: 2.4, stable: true },
  // Manganese
  { z: 25, symbol: "Mn", massNumber: 55, abundance: 100, stable: true, note: "Monoisotopic — only one stable isotope exists." },
  // Copper
  { z: 29, symbol: "Cu", massNumber: 63, abundance: 69.2, stable: true, note: "Most abundant Cu isotope — vital for electrical wiring." },
  { z: 29, symbol: "Cu", massNumber: 65, abundance: 30.8, stable: true },
  // Gallium
  { z: 31, symbol: "Ga", massNumber: 69, abundance: 60.1, stable: true },
  { z: 31, symbol: "Ga", massNumber: 71, abundance: 39.9, stable: true, note: "Used in gallium arsenide (GaAs) semiconductors and LEDs." },
  // Germanium
  { z: 32, symbol: "Ge", massNumber: 70, abundance: 20.5, stable: true },
  { z: 32, symbol: "Ge", massNumber: 72, abundance: 27.4, stable: true },
  { z: 32, symbol: "Ge", massNumber: 73, abundance: 7.8, stable: true, note: "Spin ½ — used in NMR spectroscopy." },
  { z: 32, symbol: "Ge", massNumber: 74, abundance: 36.5, stable: true, note: "Most abundant Ge isotope — used in fibre-optic cores." },
  { z: 32, symbol: "Ge", massNumber: 76, abundance: 7.7, stable: true, note: "Trace double-beta decay candidate." },
  // Selenium
  { z: 34, symbol: "Se", massNumber: 74, abundance: 0.9, stable: true },
  { z: 34, symbol: "Se", massNumber: 76, abundance: 9.4, stable: true },
  { z: 34, symbol: "Se", massNumber: 77, abundance: 7.6, stable: true },
  { z: 34, symbol: "Se", massNumber: 78, abundance: 23.8, stable: true },
  { z: 34, symbol: "Se", massNumber: 80, abundance: 49.6, stable: true, note: "Most abundant Se isotope — essential trace element in enzymes." },
  // Bromine
  { z: 35, symbol: "Br", massNumber: 79, abundance: 50.7, stable: true },
  { z: 35, symbol: "Br", massNumber: 81, abundance: 49.3, stable: true },
  // Radium
  { z: 88, symbol: "Ra", massNumber: 226, abundance: 0, stable: false, halfLife: "1,600 years", decay: "α", note: "Marie Curie's discovery — radium dial paint." },

  // ---- Task 23c: extended isotope set (Kr, Rb, Ag, Sn, Sb, Xe, Cs, Ba, W, Bi) ----
  // Krypton
  { z: 36, symbol: "Kr", massNumber: 78, abundance: 0.36, stable: true },
  { z: 36, symbol: "Kr", massNumber: 80, abundance: 2.25, stable: true },
  { z: 36, symbol: "Kr", massNumber: 82, abundance: 11.6, stable: true },
  { z: 36, symbol: "Kr", massNumber: 83, abundance: 11.5, stable: true },
  { z: 36, symbol: "Kr", massNumber: 84, abundance: 57, stable: true, note: "Most abundant Kr isotope — used in high-performance window insulation." },
  { z: 36, symbol: "Kr", massNumber: 86, abundance: 17.3, stable: true, note: "Its spectral wavelength defined the metre from 1960 to 1983." },
  // Rubidium
  { z: 37, symbol: "Rb", massNumber: 85, abundance: 72.2, stable: true },
  { z: 37, symbol: "Rb", massNumber: 87, abundance: 27.8, stable: false, halfLife: "48.8 billion years", decay: "β⁻", note: "Used in Rb-Sr dating of rocks." },
  // Silver
  { z: 47, symbol: "Ag", massNumber: 107, abundance: 51.8, stable: true, note: "Most abundant Ag isotope — gives silver its lustre and conductivity." },
  { z: 47, symbol: "Ag", massNumber: 109, abundance: 48.2, stable: true },
  // Tin (the element with the most stable isotopes — 10)
  { z: 50, symbol: "Sn", massNumber: 112, abundance: 1, stable: true },
  { z: 50, symbol: "Sn", massNumber: 114, abundance: 0.7, stable: true },
  { z: 50, symbol: "Sn", massNumber: 115, abundance: 0.3, stable: true },
  { z: 50, symbol: "Sn", massNumber: 116, abundance: 14.5, stable: true },
  { z: 50, symbol: "Sn", massNumber: 117, abundance: 7.7, stable: true },
  { z: 50, symbol: "Sn", massNumber: 118, abundance: 24.2, stable: true },
  { z: 50, symbol: "Sn", massNumber: 119, abundance: 8.6, stable: true },
  { z: 50, symbol: "Sn", massNumber: 120, abundance: 32.6, stable: true, note: "Tin has the most stable isotopes of any element — 10." },
  { z: 50, symbol: "Sn", massNumber: 122, abundance: 4.6, stable: true },
  { z: 50, symbol: "Sn", massNumber: 124, abundance: 4.6, stable: true },
  // Antimony
  { z: 51, symbol: "Sb", massNumber: 121, abundance: 57.2, stable: true },
  { z: 51, symbol: "Sb", massNumber: 123, abundance: 42.8, stable: true },
  // Xenon
  { z: 54, symbol: "Xe", massNumber: 124, abundance: 0.09, stable: true },
  { z: 54, symbol: "Xe", massNumber: 126, abundance: 0.09, stable: true },
  { z: 54, symbol: "Xe", massNumber: 128, abundance: 1.9, stable: true },
  { z: 54, symbol: "Xe", massNumber: 129, abundance: 26.4, stable: true },
  { z: 54, symbol: "Xe", massNumber: 130, abundance: 4.1, stable: true },
  { z: 54, symbol: "Xe", massNumber: 131, abundance: 21.2, stable: true },
  { z: 54, symbol: "Xe", massNumber: 132, abundance: 26.9, stable: true, note: "Most abundant Xe isotope — used in high-intensity xenon arc lamps." },
  { z: 54, symbol: "Xe", massNumber: 134, abundance: 10.4, stable: true },
  { z: 54, symbol: "Xe", massNumber: 136, abundance: 8.9, stable: true },
  // Cesium
  { z: 55, symbol: "Cs", massNumber: 133, abundance: 100, stable: true, note: "Monoisotopic — defines the second via its hyperfine transition." },
  // Barium
  { z: 56, symbol: "Ba", massNumber: 130, abundance: 0.1, stable: true },
  { z: 56, symbol: "Ba", massNumber: 132, abundance: 0.1, stable: true },
  { z: 56, symbol: "Ba", massNumber: 134, abundance: 2.4, stable: true },
  { z: 56, symbol: "Ba", massNumber: 135, abundance: 6.6, stable: true },
  { z: 56, symbol: "Ba", massNumber: 136, abundance: 7.8, stable: true },
  { z: 56, symbol: "Ba", massNumber: 137, abundance: 11.2, stable: true },
  { z: 56, symbol: "Ba", massNumber: 138, abundance: 71.7, stable: true, note: "Most abundant Ba isotope — used in 'barium meal' X-ray imaging." },
  // Tungsten
  { z: 74, symbol: "W", massNumber: 180, abundance: 0.1, stable: true },
  { z: 74, symbol: "W", massNumber: 182, abundance: 26.5, stable: true },
  { z: 74, symbol: "W", massNumber: 183, abundance: 14.3, stable: true },
  { z: 74, symbol: "W", massNumber: 184, abundance: 30.6, stable: true, note: "Most abundant W isotope — gives tungsten the highest melting point of any metal." },
  { z: 74, symbol: "W", massNumber: 186, abundance: 28.4, stable: true },
  // Bismuth
  { z: 83, symbol: "Bi", massNumber: 209, abundance: 100, stable: false, halfLife: "1.9×10¹⁹ years", decay: "α", note: "Once thought stable — actually barely radioactive; half-life a billion times the age of the universe." },

  // ---- Task 25d: extended isotope set (Zr, Mo, Tc, Ru, Pd, Cd, In, Te, La, Ce, Nd, Gd, Hf, Re, Pt, Hg, Po, Rn) ----
  // Zirconium
  { z: 40, symbol: "Zr", massNumber: 90, abundance: 51.5, stable: true, note: "Most abundant Zr isotope — Zr alloys clad nuclear fuel rods because Zr barely absorbs neutrons." },
  { z: 40, symbol: "Zr", massNumber: 91, abundance: 11.2, stable: true, note: "Spin 5/2 — used in NMR spectroscopy." },
  { z: 40, symbol: "Zr", massNumber: 92, abundance: 17.1, stable: true },
  { z: 40, symbol: "Zr", massNumber: 94, abundance: 17.4, stable: true },
  { z: 40, symbol: "Zr", massNumber: 96, abundance: 2.8, stable: true, note: "Trace double-beta decay candidate." },
  // Molybdenum
  { z: 42, symbol: "Mo", massNumber: 92, abundance: 14.8, stable: true },
  { z: 42, symbol: "Mo", massNumber: 95, abundance: 15.9, stable: true },
  { z: 42, symbol: "Mo", massNumber: 96, abundance: 16.7, stable: true },
  { z: 42, symbol: "Mo", massNumber: 98, abundance: 24.1, stable: true, note: "Most abundant Mo isotope — cofactor in nitrogenase enzymes that fix atmospheric N₂." },
  { z: 42, symbol: "Mo", massNumber: 100, abundance: 9.6, stable: true, note: "Trace double-beta decay candidate." },
  { z: 42, symbol: "Mo", massNumber: 99, abundance: 0, stable: false, halfLife: "66 hours", decay: "β⁻", note: "Parent of Tc-99m — the workhorse isotope of medical imaging." },
  // Technetium (no stable isotopes — all synthetic or cosmogenic)
  { z: 43, symbol: "Tc", massNumber: 99, abundance: 0, stable: false, halfLife: "211,000 years", decay: "β⁻", note: "Long-lived fission product — first artificially produced element (1937). Its short-lived metastable excited state Tc-99m (t½ 6 h, γ) is the world's most-used medical imaging radioisotope (SPECT scans)." },
  // Ruthenium
  { z: 44, symbol: "Ru", massNumber: 99, abundance: 12.8, stable: true },
  { z: 44, symbol: "Ru", massNumber: 101, abundance: 17.0, stable: true },
  { z: 44, symbol: "Ru", massNumber: 102, abundance: 31.6, stable: true, note: "Most abundant Ru isotope — used in hard-drive platters and electrical contacts." },
  { z: 44, symbol: "Ru", massNumber: 104, abundance: 18.6, stable: true },
  // Palladium
  { z: 46, symbol: "Pd", massNumber: 105, abundance: 22.3, stable: true, note: "Spin 5/2 — used in NMR." },
  { z: 46, symbol: "Pd", massNumber: 106, abundance: 27.3, stable: true },
  { z: 46, symbol: "Pd", massNumber: 108, abundance: 26.5, stable: true, note: "Pd absorbs up to 900× its volume of hydrogen — used in H₂ purification." },
  { z: 46, symbol: "Pd", massNumber: 110, abundance: 11.7, stable: true },
  // Cadmium
  { z: 48, symbol: "Cd", massNumber: 110, abundance: 12.5, stable: true },
  { z: 48, symbol: "Cd", massNumber: 111, abundance: 12.8, stable: true },
  { z: 48, symbol: "Cd", massNumber: 112, abundance: 24.1, stable: true },
  { z: 48, symbol: "Cd", massNumber: 113, abundance: 12.2, stable: true, note: "One of the highest neutron-capture cross-sections — used in reactor control rods." },
  { z: 48, symbol: "Cd", massNumber: 114, abundance: 28.7, stable: true, note: "Most abundant Cd isotope — found in Ni-Cd rechargeable batteries." },
  // Indium
  { z: 49, symbol: "In", massNumber: 113, abundance: 4.3, stable: true, note: "Spin 9/2 — used in NMR." },
  { z: 49, symbol: "In", massNumber: 115, abundance: 95.7, stable: false, halfLife: "4.4×10¹⁴ years", decay: "β⁻", note: "Vastly long half-life — treated as stable for chemistry; key use in ITO touchscreens." },
  // Tellurium
  { z: 52, symbol: "Te", massNumber: 122, abundance: 2.55, stable: true },
  { z: 52, symbol: "Te", massNumber: 124, abundance: 4.74, stable: true },
  { z: 52, symbol: "Te", massNumber: 125, abundance: 7.07, stable: true, note: "Spin ½ — used in NMR." },
  { z: 52, symbol: "Te", massNumber: 126, abundance: 18.84, stable: true },
  { z: 52, symbol: "Te", massNumber: 128, abundance: 31.74, stable: false, halfLife: "2.2×10²⁴ years", decay: "β⁻β⁻", note: "Double-beta decay candidate — half-life 160 trillion × age of universe." },
  { z: 52, symbol: "Te", massNumber: 130, abundance: 34.08, stable: false, halfLife: "7.9×10²⁰ years", decay: "β⁻β⁻", note: "Most abundant Te isotope; double-beta decay candidate." },
  // Lanthanum
  { z: 57, symbol: "La", massNumber: 138, abundance: 0.09, stable: false, halfLife: "1.05×10¹¹ years", decay: "β⁻/ε", note: "Rare primordial radioisotope — used in La-Ba dating." },
  { z: 57, symbol: "La", massNumber: 139, abundance: 99.91, stable: true, note: "Most abundant La isotope — high-index-of-refraction glass for camera lenses." },
  // Cerium
  { z: 58, symbol: "Ce", massNumber: 136, abundance: 0.19, stable: true },
  { z: 58, symbol: "Ce", massNumber: 138, abundance: 0.25, stable: true },
  { z: 58, symbol: "Ce", massNumber: 140, abundance: 88.5, stable: true, note: "Most abundant Ce isotope — cerium-oxide polish for telescope mirrors and glass." },
  { z: 58, symbol: "Ce", massNumber: 142, abundance: 11.1, stable: false, halfLife: "5×10¹⁶ years", decay: "α", note: "Barely radioactive — Ce is the most abundant rare-earth element in Earth's crust." },
  // Neodymium
  { z: 60, symbol: "Nd", massNumber: 142, abundance: 27.2, stable: true, note: "Most abundant Nd isotope — NdFeB magnets are the strongest permanent magnets." },
  { z: 60, symbol: "Nd", massNumber: 143, abundance: 12.2, stable: true },
  { z: 60, symbol: "Nd", massNumber: 144, abundance: 23.8, stable: false, halfLife: "2.3×10¹⁵ years", decay: "α", note: "Barely radioactive — among the few α-emitting 'stable' nuclides." },
  { z: 60, symbol: "Nd", massNumber: 146, abundance: 17.2, stable: true },
  { z: 60, symbol: "Nd", massNumber: 150, abundance: 5.6, stable: false, halfLife: "6.7×10¹⁸ years", decay: "β⁻β⁻", note: "Double-beta decay candidate." },
  // Gadolinium
  { z: 64, symbol: "Gd", massNumber: 152, abundance: 0.2, stable: false, halfLife: "1.1×10¹⁴ years", decay: "α" },
  { z: 64, symbol: "Gd", massNumber: 155, abundance: 14.8, stable: true },
  { z: 64, symbol: "Gd", massNumber: 156, abundance: 20.5, stable: true },
  { z: 64, symbol: "Gd", massNumber: 157, abundance: 15.7, stable: true, note: "Highest thermal-neutron capture cross-section of any stable nuclide — Gd in nuclear control rods & MRI contrast agents." },
  { z: 64, symbol: "Gd", massNumber: 158, abundance: 24.8, stable: true, note: "Most abundant Gd isotope." },
  { z: 64, symbol: "Gd", massNumber: 160, abundance: 21.9, stable: false, halfLife: "1.3×10²¹ years", decay: "β⁻β⁻" },
  // Hafnium
  { z: 72, symbol: "Hf", massNumber: 174, abundance: 0.16, stable: false, halfLife: "2×10¹⁵ years", decay: "α", note: "Barely radioactive — rare α-emitter among stable-looking nuclides." },
  { z: 72, symbol: "Hf", massNumber: 176, abundance: 5.26, stable: true },
  { z: 72, symbol: "Hf", massNumber: 177, abundance: 18.6, stable: true, note: "Spin ½ — used in NMR." },
  { z: 72, symbol: "Hf", massNumber: 178, abundance: 27.28, stable: true },
  { z: 72, symbol: "Hf", massNumber: 180, abundance: 35.08, stable: true, note: "Most abundant Hf isotope — Hf absorbs neutrons strongly, so it complements Zr cladding as control-rod material." },
  // Rhenium
  { z: 75, symbol: "Re", massNumber: 185, abundance: 37.4, stable: true, note: "Only stable Re isotope." },
  { z: 75, symbol: "Re", massNumber: 187, abundance: 62.6, stable: false, halfLife: "4.1×10¹⁰ years", decay: "β⁻", note: "Most abundant Re isotope — used with Os in Re-Os dating of meteorites & ancient ores." },
  // Platinum
  { z: 78, symbol: "Pt", massNumber: 190, abundance: 0.014, stable: false, halfLife: "4.8×10¹¹ years", decay: "α" },
  { z: 78, symbol: "Pt", massNumber: 192, abundance: 0.78, stable: true },
  { z: 78, symbol: "Pt", massNumber: 194, abundance: 32.9, stable: true },
  { z: 78, symbol: "Pt", massNumber: 195, abundance: 33.8, stable: true, note: "Most abundant Pt isotope — spin ½, used in NMR (¹⁹⁵Pt)." },
  { z: 78, symbol: "Pt", massNumber: 196, abundance: 25.2, stable: true },
  { z: 78, symbol: "Pt", massNumber: 198, abundance: 7.4, stable: true },
  // Mercury
  { z: 80, symbol: "Hg", massNumber: 196, abundance: 0.15, stable: true },
  { z: 80, symbol: "Hg", massNumber: 198, abundance: 9.97, stable: true },
  { z: 80, symbol: "Hg", massNumber: 199, abundance: 16.87, stable: true, note: "Spin ½ — used in NMR." },
  { z: 80, symbol: "Hg", massNumber: 200, abundance: 23.1, stable: true },
  { z: 80, symbol: "Hg", massNumber: 201, abundance: 13.18, stable: true },
  { z: 80, symbol: "Hg", massNumber: 202, abundance: 29.86, stable: true, note: "Most abundant Hg isotope — the only metal liquid at room temperature." },
  { z: 80, symbol: "Hg", massNumber: 204, abundance: 6.87, stable: true },
  // Polonium
  { z: 84, symbol: "Po", massNumber: 209, abundance: 0, stable: false, halfLife: "102 years", decay: "α", note: "Longest-lived Po isotope — discovered by Marie Curie, named after her native Poland." },
  { z: 84, symbol: "Po", massNumber: 210, abundance: 0, stable: false, halfLife: "138 days", decay: "α", note: "Famously hot α-emitter — used in anti-static brushes; infamously used to poison Alexander Litvinenko." },
  // Radon
  { z: 86, symbol: "Rn", massNumber: 222, abundance: 0, stable: false, halfLife: "3.8 days", decay: "α", note: "Daughter of Ra-226 — seeps from soil into basements; the leading non-smoking cause of lung cancer." },
];

export function getIsotopes(z: number): Isotope[] {
  return ISOTOPES.filter((i) => i.z === z).sort((a, b) => a.massNumber - b.massNumber);
}

export const hasIsotopes = (z: number) => ISOTOPES.some((i) => i.z === z);
