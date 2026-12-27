// English strings for the "equilibrium" module.
// Auto-translated into all locales by scripts/generate-translations.ts.
// Add every user-visible string of the module here (prefix: "equilibrium.").
export const keys: Record<string, string> = {
  "nav.equilibrium": "Equilibrium",
  "module.equilibrium.title": "Equilibrium Simulator",
  "module.equilibrium.desc": "Interactive Le Chatelier simulator — change concentration, temperature or pressure and watch a reversible reaction shift to restore equilibrium.",

  // Tabs
  "eq.tab.simulator": "Simulator",
  "eq.tab.learn": "Learn",

  // Reaction identity card
  "eq.reaction.exothermic": "Exothermic",
  "eq.reaction.reversible": "Reversible gas-phase reaction (Haber process)",
  "eq.reaction.kcLabel": "Equilibrium constant",

  // Species names
  "eq.species.n2": "Nitrogen",
  "eq.species.h2": "Hydrogen",
  "eq.species.nh3": "Ammonia",

  // Controls card
  "eq.controls.title": "Reaction conditions",
  "eq.controls.hint": "Set the starting mixture, temperature and vessel volume. The simulation relaxes the mixture to equilibrium and charts the full concentration–time path.",
  "eq.slider.temp": "Temperature",
  "eq.slider.volume": "Vessel volume",
  "eq.controls.reset": "Reset experiment",
  "eq.controls.pressure": "Total pressure",
  "eq.controls.pressureNote": "Ideal-gas estimate. The industrial Haber process runs at 100–200 atm.",

  // Stress buttons
  "eq.stress.title": "Apply a stress (Le Chatelier)",
  "eq.stress.hint": "Press a stress button to perturb the current mixture — the chart then shows the relaxation to the new equilibrium.",
  "eq.stress.addN2": "Add N₂",
  "eq.stress.addH2": "Add H₂",
  "eq.stress.removeNH3": "Remove NH₃",
  "eq.stress.incT": "Increase T",
  "eq.stress.decT": "Decrease T",
  "eq.stress.incP": "Increase P",
  "eq.stress.decP": "Decrease P",

  // Gamification
  "eq.xp.note": "Exploring stresses earns XP ({count}/3 this session)",

  // Explanation banners
  "eq.banner.addN2": "N₂ added — [N₂] jumps up, so Q < Kc. The equilibrium shifts FORWARD to consume the added N₂.",
  "eq.banner.addH2": "H₂ added — [H₂] jumps up, so Q < Kc. The equilibrium shifts FORWARD to consume the added H₂.",
  "eq.banner.removeNH3": "NH₃ removed — Q drops below Kc, so the equilibrium shifts FORWARD to replace some of the removed NH₃.",
  "eq.banner.incT": "Heated to {t} K — this reaction is exothermic, so heat acts like a product. The equilibrium shifts in the endothermic (REVERSE) direction and Kc falls ({k0} → {k1}).",
  "eq.banner.decT": "Cooled to {t} K — removing heat favours the exothermic (FORWARD) direction and Kc rises ({k0} → {k1}).",
  "eq.banner.incP": "Compressed to {v} L — every concentration rises, so Q falls below Kc. The equilibrium shifts FORWARD, toward the side with fewer gas moles (4 mol → 2 mol).",
  "eq.banner.decP": "Expanded to {v} L — every concentration falls, so Q rises above Kc. The equilibrium shifts REVERSE, toward the side with more gas moles (2 mol → 4 mol).",
  "eq.banner.reset": "Experiment reset — the mixture is back at equilibrium at 500 K in a 2 L vessel.",
  "eq.banner.slider": "Composition changed — the simulation relaxes from the new mixture toward equilibrium.",
  "eq.banner.sliderT": "Temperature set to {t} K — Kc is now {kc}; the mixture relaxes toward the new equilibrium.",
  "eq.banner.sliderV": "Volume set to {v} L — concentrations rescaled ×{factor} (a pressure stress); the system relaxes toward equilibrium.",

  // Q vs Kc indicator card
  "eq.qk.title": "Q vs Kc — which way will it shift?",
  "eq.qk.q": "Q (reaction quotient)",
  "eq.qk.k": "Kc at {t} K",
  "eq.qk.zoneFwd": "Q < Kc · forward",
  "eq.qk.zoneRev": "Q > Kc · reverse",
  "eq.qk.status.eq": "At equilibrium",
  "eq.qk.status.fwd": "Shifting forward",
  "eq.qk.status.rev": "Shifting reverse",
  "eq.qk.dirFwd": "Net forward reaction — NH₃ is forming until Q = Kc again.",
  "eq.qk.dirRev": "Net reverse reaction — NH₃ is decomposing until Q = Kc again.",
  "eq.qk.dirEq": "Q = Kc — no net change; forward and reverse rates are equal.",

  // Concentration–time chart
  "eq.chart.title": "Concentration vs time",
  "eq.chart.x": "simulated time",
  "eq.chart.zoomNote": "The y-axis auto-zooms to the relaxation window so even small shifts stay visible.",

  // Equilibrium readout table
  "eq.table.title": "Equilibrium concentrations",
  "eq.table.species": "Species",
  "eq.table.start": "Start (M)",
  "eq.table.change": "Change (M)",
  "eq.table.eq": "Equilibrium (M)",
  "eq.table.kc": "Kc({t} K) = {kc}",
  "eq.table.note": "Kc depends only on temperature — concentration and volume changes never alter it.",

  // Learn tab
  "eq.learn.principleTitle": "Le Chatelier's principle",
  "eq.learn.principle": "When a system at equilibrium is disturbed by a change in concentration, temperature or pressure, the system shifts in the direction that opposes the change, and then re-establishes equilibrium.",
  "eq.learn.concTitle": "Effect of concentration",
  "eq.learn.conc": "Adding a reactant (or removing a product) shifts the equilibrium FORWARD; removing a reactant (or adding a product) shifts it REVERSE. Kc is unchanged — only the position of equilibrium moves.",
  "eq.learn.tempTitle": "Effect of temperature",
  "eq.learn.temp": "Heating shifts the equilibrium in the ENDOTHERMIC direction; cooling favours the EXOTHERMIC direction. Temperature is the only stress that changes Kc itself. For N₂ + 3H₂ ⇌ 2NH₃ (ΔH = −92 kJ/mol): Kc(300 K) ≈ 1.3×10⁶, Kc(500 K) = 0.5, Kc(700 K) ≈ 9.0×10⁻⁴.",
  "eq.learn.pressureTitle": "Effect of pressure (volume)",
  "eq.learn.pressure": "Compression (smaller volume) shifts the equilibrium toward the side with FEWER gas moles; expansion toward MORE moles. Here 4 mol of gas become 2 mol of NH₃, so squeezing the vessel favours ammonia. Volume changes never change Kc. Adding an inert gas at constant volume causes no shift.",
  "eq.learn.catalystTitle": "Effect of a catalyst",
  "eq.learn.catalyst": "A catalyst lowers the activation energy of the forward and reverse steps equally. Equilibrium is reached much faster, but its position and Kc stay exactly the same — no shift, just speed.",
  "eq.learn.examplesTitle": "Worked examples",
  "eq.learn.ex1Title": "Example 1 — adding H₂ at constant temperature",
  "eq.learn.ex1": "At 500 K (Kc = 0.5) a mixture is at equilibrium: [N₂] = 0.615 M, [H₂] = 1.245 M, [NH₃] = 0.770 M, so Q = Kc. Inject H₂ until [H₂] = 1.495 M. Now Q = 0.770² / (0.615 × 1.495³) = 0.593 / 2.055 = 0.289 < Kc, so the shift is FORWARD. At the new equilibrium: [NH₃] rises 0.770 → 0.855 M (+0.085), [H₂] falls 1.495 → 1.367 M and [N₂] falls 0.615 → 0.572 M. Only part of the added H₂ is consumed — the final composition differs from the original.",
  "eq.learn.ex2Title": "Example 2 — compressing the vessel",
  "eq.learn.ex2": "The same equilibrium mixture is squeezed from 2 L to 1 L at constant temperature. Every concentration doubles, so Q′ = Q / 2² = 0.5 / 4 = 0.125 (Q scales as f^Δn with Δn = 2 − 4 = −2). Since Q < Kc the shift is FORWARD, toward fewer gas moles, and more NH₃ forms until Q = Kc again. This is exactly why the Haber process runs at 100–200 atm.",

  // Toasts (edge cases)
  "eq.toast.concCap": "That species is already at its 2.0 M limit.",
  "eq.toast.zero": "That species is already at 0 M.",
  "eq.toast.tMax": "Already at the maximum of 1000 K.",
  "eq.toast.tMin": "Already at the minimum of 300 K.",
  "eq.toast.vMin": "Volume is already at 1 L — pressure is at its maximum.",
  "eq.toast.vMax": "Volume is already at 10 L — pressure is at its minimum.",
};
