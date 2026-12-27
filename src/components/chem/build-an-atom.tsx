"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Atom,
  Plus,
  Minus,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Sparkles,
  Trophy,
  Target,
  Layers,
  Zap,
  ChevronRight,
  CircleDot,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useGame } from "@/store/game";
import { getElement } from "@/lib/chem/elements";

// 3D Bohr preview — dynamic import (ssr:false) like element-detail.tsx
const BohrModel = dynamic(() => import("./bohr-model"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  ),
});

const SHELL_CAPS = [2, 8, 18, 32, 32, 18, 8];

type ParticleId = "proton" | "neutron" | "electron";

interface Particle {
  id: ParticleId;
  name: string;
  symbol: string;
  color: string;
  desc: string;
}

const PARTICLES: Particle[] = [
  { id: "proton", name: "Proton", symbol: "p⁺", color: "#ff5a3c", desc: "+1 charge · in nucleus" },
  { id: "neutron", name: "Neutron", symbol: "n⁰", color: "#cfd3da", desc: "neutral · in nucleus" },
  { id: "electron", name: "Electron", symbol: "e⁻", color: "#5eead4", desc: "−1 charge · orbits nucleus" },
];

interface Challenge {
  id: string;
  title: string;
  hint: string;
  protons: number;
  neutrons: number;
  electrons: number;
}

const CHALLENGES: Challenge[] = [
  {
    id: "carbon",
    title: "Build a stable Carbon atom",
    hint: "Z = 6 · the element of life",
    protons: 6,
    neutrons: 6,
    electrons: 6,
  },
  {
    id: "oxygen",
    title: "Build Oxygen",
    hint: "Z = 8 · the breath of life",
    protons: 8,
    neutrons: 8,
    electrons: 8,
  },
  {
    id: "neon",
    title: "Build Neon with a full octet",
    hint: "Noble gas · outer shell complete",
    protons: 10,
    neutrons: 10,
    electrons: 10,
  },
  {
    id: "sodium",
    title: "Build Sodium",
    hint: "Z = 11 · explodes in water",
    protons: 11,
    neutrons: 12,
    electrons: 11,
  },
  {
    id: "na-ion",
    title: "Build a Na⁺ ion",
    hint: "Sodium that lost one electron",
    protons: 11,
    neutrons: 12,
    electrons: 10,
  },
  {
    id: "chlorine",
    title: "Build Chlorine",
    hint: "Z = 17 · a reactive halogen",
    protons: 17,
    neutrons: 18,
    electrons: 17,
  },
  {
    id: "cl-ion",
    title: "Build a Cl⁻ ion",
    hint: "Chlorine that gained one electron",
    protons: 17,
    neutrons: 18,
    electrons: 18,
  },
  {
    id: "calcium",
    title: "Build Calcium",
    hint: "Z = 20 · strong bones & shells",
    protons: 20,
    neutrons: 20,
    electrons: 20,
  },
  {
    id: "ca-ion",
    title: "Build a Ca²⁺ ion",
    hint: "Calcium that lost two electrons",
    protons: 20,
    neutrons: 20,
    electrons: 18,
  },
  {
    id: "c14",
    title: "Build Carbon-14 isotope",
    hint: "Z = 6, but 8 neutrons · used in radiocarbon dating",
    protons: 6,
    neutrons: 8,
    electrons: 6,
  },
  {
    id: "aluminum",
    title: "Build Aluminum",
    hint: "Z = 13 · lightweight metal for cans & planes",
    protons: 13,
    neutrons: 14,
    electrons: 13,
  },
  {
    id: "al-ion",
    title: "Build an Al³⁺ ion",
    hint: "Aluminum that lost three electrons",
    protons: 13,
    neutrons: 14,
    electrons: 10,
  },
  {
    id: "phosphorus",
    title: "Build Phosphorus",
    hint: "Z = 15 · in DNA and matches",
    protons: 15,
    neutrons: 16,
    electrons: 15,
  },
  {
    id: "p32",
    title: "Build Phosphorus-32 isotope",
    hint: "Z = 15, 17 neutrons · radioactive tracer in medicine",
    protons: 15,
    neutrons: 17,
    electrons: 15,
  },
  {
    id: "iron",
    title: "Build Iron",
    hint: "Z = 26 · core of Earth and your blood",
    protons: 26,
    neutrons: 30,
    electrons: 26,
  },
  {
    id: "fe2-ion",
    title: "Build an Fe²⁺ ion",
    hint: "Iron(II) · lost 2 electrons, found in hemoglobin",
    protons: 26,
    neutrons: 30,
    electrons: 24,
  },
  {
    id: "fe3-ion",
    title: "Build an Fe³⁺ ion",
    hint: "Iron(III) · lost 3 electrons, rusts red",
    protons: 26,
    neutrons: 30,
    electrons: 23,
  },
  {
    id: "copper",
    title: "Build Copper",
    hint: "Z = 29 · reddish metal that wires the world",
    protons: 29,
    neutrons: 35,
    electrons: 29,
  },
  {
    id: "u238",
    title: "Build Uranium-238",
    hint: "Z = 92, 146 neutrons · fuels nuclear reactors",
    protons: 92,
    neutrons: 146,
    electrons: 92,
  },
  {
    id: "argon",
    title: "Build Argon",
    hint: "Z = 18 · noble gas that fills light bulbs",
    protons: 18,
    neutrons: 22,
    electrons: 18,
  },
  {
    id: "potassium",
    title: "Build Potassium",
    hint: "Z = 19 · keeps your heart beating",
    protons: 19,
    neutrons: 20,
    electrons: 19,
  },
  {
    id: "k-ion",
    title: "Build a K⁺ ion",
    hint: "Potassium that lost one electron · key ion in nerves",
    protons: 19,
    neutrons: 20,
    electrons: 18,
  },
  {
    id: "titanium",
    title: "Build Titanium",
    hint: "Z = 22 · strong light metal for spacecraft",
    protons: 22,
    neutrons: 26,
    electrons: 22,
  },
  {
    id: "zinc",
    title: "Build Zinc",
    hint: "Z = 30 · galvanizes steel against rust",
    protons: 30,
    neutrons: 35,
    electrons: 30,
  },
  {
    id: "zn2-ion",
    title: "Build a Zn²⁺ ion",
    hint: "Zinc that lost two electrons · transition metal ion",
    protons: 30,
    neutrons: 35,
    electrons: 28,
  },
  {
    id: "silver",
    title: "Build Silver",
    hint: "Z = 47 · the shiniest metal, best conductor",
    protons: 47,
    neutrons: 60,
    electrons: 47,
  },
  {
    id: "au-ion",
    title: "Build an Au³⁺ ion",
    hint: "Gold(III) · lost 3 electrons, used in gold plating",
    protons: 79,
    neutrons: 118,
    electrons: 76,
  },
  {
    id: "u235",
    title: "Build Uranium-235",
    hint: "Z = 92, 143 neutrons · fissile, powers reactors & bombs",
    protons: 92,
    neutrons: 143,
    electrons: 92,
  },
  {
    id: "pu239",
    title: "Build Plutonium-239",
    hint: "Z = 94, 145 neutrons · synthetic, fissile bomb material",
    protons: 94,
    neutrons: 145,
    electrons: 94,
  },
  { id: "helium", title: "Build Helium", hint: "Z = 2 · party balloons & Sun's fuel", protons: 2, neutrons: 2, electrons: 2 },
  { id: "krypton", title: "Build Krypton", hint: "Z = 36 · noble gas in some lasers", protons: 36, neutrons: 48, electrons: 36 },
  { id: "xenon", title: "Build Xenon", hint: "Z = 54 · bright car headlights", protons: 54, neutrons: 77, electrons: 54 },
  { id: "radon", title: "Build Radon", hint: "Z = 86 · radioactive noble gas from soil", protons: 86, neutrons: 136, electrons: 86 },
  { id: "lithium", title: "Build Lithium", hint: "Z = 3 · lightest metal, in batteries", protons: 3, neutrons: 4, electrons: 3 },
  { id: "li-ion", title: "Build a Li⁺ ion", hint: "Lithium that lost one electron · in Li-ion batteries", protons: 3, neutrons: 4, electrons: 2 },
  { id: "rubidium", title: "Build Rubidium", hint: "Z = 37 · ultra-precise atomic clocks", protons: 37, neutrons: 48, electrons: 37 },
  { id: "cesium", title: "Build Cesium", hint: "Z = 55 · defines the SI second", protons: 55, neutrons: 78, electrons: 55 },
  { id: "beryllium", title: "Build Beryllium", hint: "Z = 4 · X-ray windows & aerospace", protons: 4, neutrons: 5, electrons: 4 },
  { id: "magnesium", title: "Build Magnesium", hint: "Z = 12 · burns bright white in flares", protons: 12, neutrons: 12, electrons: 12 },
  { id: "mg2-ion", title: "Build a Mg²⁺ ion", hint: "Magnesium that lost two electrons · in chlorophyll", protons: 12, neutrons: 12, electrons: 10 },
  { id: "strontium", title: "Build Strontium", hint: "Z = 38 · red color in fireworks", protons: 38, neutrons: 50, electrons: 38 },
  { id: "barium", title: "Build Barium", hint: "Z = 56 · green fireworks & barium meals", protons: 56, neutrons: 82, electrons: 56 },
  { id: "nitrogen", title: "Build Nitrogen", hint: "Z = 7 · 78% of the air you breathe", protons: 7, neutrons: 7, electrons: 7 },
  { id: "fluorine", title: "Build Fluorine", hint: "Z = 9 · most reactive element", protons: 9, neutrons: 10, electrons: 9 },
  { id: "f-ion", title: "Build an F⁻ ion", hint: "Fluorine that gained one electron · in toothpaste", protons: 9, neutrons: 10, electrons: 10 },
  { id: "sulfur", title: "Build Sulfur", hint: "Z = 16 · yellow, smells like eggs", protons: 16, neutrons: 16, electrons: 16 },
  { id: "s2-ion", title: "Build an S²⁻ ion", hint: "Sulfide ion · gained two electrons", protons: 16, neutrons: 16, electrons: 18 },
  { id: "selenium", title: "Build Selenium", hint: "Z = 34 · in photocopiers & dandruff shampoo", protons: 34, neutrons: 45, electrons: 34 },
  { id: "bromine", title: "Build Bromine", hint: "Z = 35 · only liquid nonmetal at room temp", protons: 35, neutrons: 45, electrons: 35 },
  { id: "br-ion", title: "Build a Br⁻ ion", hint: "Bromide ion · gained one electron", protons: 35, neutrons: 45, electrons: 36 },
  { id: "iodine", title: "Build Iodine", hint: "Z = 53 · purple solid, sublimes to violet gas", protons: 53, neutrons: 74, electrons: 53 },
  { id: "i-ion", title: "Build an I⁻ ion", hint: "Iodide ion · in table salt & thyroid", protons: 53, neutrons: 74, electrons: 54 },
  { id: "boron", title: "Build Boron", hint: "Z = 5 · in heat-resistant Pyrex glass", protons: 5, neutrons: 6, electrons: 5 },
  { id: "silicon", title: "Build Silicon", hint: "Z = 14 · the heart of every computer chip", protons: 14, neutrons: 14, electrons: 14 },
  { id: "germanium", title: "Build Germanium", hint: "Z = 32 · early transistor semiconductor", protons: 32, neutrons: 41, electrons: 32 },
  { id: "arsenic", title: "Build Arsenic", hint: "Z = 33 · notorious poison & semiconductor", protons: 33, neutrons: 42, electrons: 33 },
  { id: "antimony", title: "Build Antimony", hint: "Z = 51 · in flame retardants", protons: 51, neutrons: 71, electrons: 51 },
  { id: "tellurium", title: "Build Tellurium", hint: "Z = 52 · in solar panels & CDs", protons: 52, neutrons: 76, electrons: 52 },
  { id: "vanadium", title: "Build Vanadium", hint: "Z = 23 · strong steel & redox batteries", protons: 23, neutrons: 28, electrons: 23 },
  { id: "chromium", title: "Build Chromium", hint: "Z = 24 · shiny chrome plating", protons: 24, neutrons: 28, electrons: 24 },
  { id: "cr3-ion", title: "Build a Cr³⁺ ion", hint: "Chromium(III) · gives rubies their red", protons: 24, neutrons: 28, electrons: 21 },
  { id: "manganese", title: "Build Manganese", hint: "Z = 25 · toughens steel & in batteries", protons: 25, neutrons: 30, electrons: 25 },
  { id: "mn2-ion", title: "Build an Mn²⁺ ion", hint: "Manganese(II) · pale pink ion", protons: 25, neutrons: 30, electrons: 23 },
  { id: "cobalt", title: "Build Cobalt", hint: "Z = 27 · deep blue in pottery & batteries", protons: 27, neutrons: 32, electrons: 27 },
  { id: "co2-ion", title: "Build a Co²⁺ ion", hint: "Cobalt(II) · lost two electrons", protons: 27, neutrons: 32, electrons: 25 },
  { id: "nickel", title: "Build Nickel", hint: "Z = 28 · in stainless steel & coins", protons: 28, neutrons: 31, electrons: 28 },
  { id: "ni2-ion", title: "Build a Ni²⁺ ion", hint: "Nickel(II) · green ion in solution", protons: 28, neutrons: 31, electrons: 26 },
  { id: "gallium", title: "Build Gallium", hint: "Z = 31 · melts in your hand (29°C)", protons: 31, neutrons: 39, electrons: 31 },
  { id: "tin", title: "Build Tin", hint: "Z = 50 · solder & tin cans", protons: 50, neutrons: 69, electrons: 50 },
  { id: "tungsten", title: "Build Tungsten", hint: "Z = 74 · highest melting point, bulb filaments", protons: 74, neutrons: 110, electrons: 74 },
  { id: "platinum", title: "Build Platinum", hint: "Z = 78 · precious catalyst in car exhausts", protons: 78, neutrons: 117, electrons: 78 },
  { id: "gold", title: "Build Gold", hint: "Z = 79 · the timeless symbol of wealth", protons: 79, neutrons: 118, electrons: 79 },
  { id: "mercury", title: "Build Mercury", hint: "Z = 80 · only liquid metal at room temp", protons: 80, neutrons: 121, electrons: 80 },
  { id: "hg2-ion", title: "Build an Hg²⁺ ion", hint: "Mercury(II) · lost two electrons", protons: 80, neutrons: 121, electrons: 78 },
  { id: "lead", title: "Build Lead", hint: "Z = 82 · dense, soft, in car batteries", protons: 82, neutrons: 125, electrons: 82 },
  { id: "pb2-ion", title: "Build a Pb²⁺ ion", hint: "Lead(II) · lost two electrons", protons: 82, neutrons: 125, electrons: 80 },
  { id: "bismuth", title: "Build Bismuth", hint: "Z = 83 · rainbow stair-step crystals", protons: 83, neutrons: 126, electrons: 83 },
  { id: "h2-isotope", title: "Build Deuterium (²H)", hint: "Z = 1, 1 neutron · heavy hydrogen in heavy water", protons: 1, neutrons: 1, electrons: 1 },
  { id: "h3-isotope", title: "Build Tritium (³H)", hint: "Z = 1, 2 neutrons · radioactive, in glow signs", protons: 1, neutrons: 2, electrons: 1 },
  { id: "o18-isotope", title: "Build Oxygen-18", hint: "Z = 8, 10 neutrons · in paleoclimate studies", protons: 8, neutrons: 10, electrons: 8 },
  { id: "co60-isotope", title: "Build Cobalt-60", hint: "Z = 27, 33 neutrons · radiotherapy for cancer", protons: 27, neutrons: 33, electrons: 27 },
  { id: "i131-isotope", title: "Build Iodine-131", hint: "Z = 53, 78 neutrons · treats thyroid disorders", protons: 53, neutrons: 78, electrons: 53 },
  { id: "th232", title: "Build Thorium-232", hint: "Z = 90, 142 neutrons · potential nuclear fuel", protons: 90, neutrons: 142, electrons: 90 },
  { id: "scandium", title: "Build Scandium", hint: "Z = 21 · rare transition metal in bikes", protons: 21, neutrons: 24, electrons: 21 },
  { id: "cr", title: "Build Chromium", hint: "Z = 24 · shiny chrome plating", protons: 24, neutrons: 28, electrons: 24 },
  { id: "mn", title: "Build Manganese", hint: "Z = 25 · toughens steel", protons: 25, neutrons: 30, electrons: 25 },
  { id: "co", title: "Build Cobalt", hint: "Z = 27 · blue in pottery & batteries", protons: 27, neutrons: 32, electrons: 27 },
  { id: "ni", title: "Build Nickel", hint: "Z = 28 · in stainless steel & coins", protons: 28, neutrons: 31, electrons: 28 },
  { id: "ga", title: "Build Gallium", hint: "Z = 31 · melts in your hand (29°C)", protons: 31, neutrons: 39, electrons: 31 },
  { id: "ge", title: "Build Germanium", hint: "Z = 32 · early transistor semiconductor", protons: 32, neutrons: 41, electrons: 32 },
  { id: "se", title: "Build Selenium", hint: "Z = 34 · in photocopiers & dandruff shampoo", protons: 34, neutrons: 45, electrons: 34 },
  { id: "rb", title: "Build Rubidium", hint: "Z = 37 · ultra-precise atomic clocks", protons: 37, neutrons: 48, electrons: 37 },
  { id: "sr", title: "Build Strontium", hint: "Z = 38 · red color in fireworks", protons: 38, neutrons: 50, electrons: 38 },
  { id: "y", title: "Build Yttrium", hint: "Z = 39 · red phosphors in screens", protons: 39, neutrons: 50, electrons: 39 },
  { id: "zr", title: "Build Zirconium", hint: "Z = 40 · nuclear fuel rod cladding", protons: 40, neutrons: 51, electrons: 40 },
  { id: "nb", title: "Build Niobium", hint: "Z = 41 · superconducting magnets in MRI", protons: 41, neutrons: 52, electrons: 41 },
  { id: "mo", title: "Build Molybdenum", hint: "Z = 42 · strengthens steel, in enzymes", protons: 42, neutrons: 54, electrons: 42 },
  { id: "tc", title: "Build Technetium-99", hint: "Z = 43 · medical imaging tracer", protons: 43, neutrons: 56, electrons: 43 },
  { id: "ru", title: "Build Ruthenium", hint: "Z = 44 · hard-drive coatings", protons: 44, neutrons: 57, electrons: 44 },
  { id: "rh", title: "Build Rhodium", hint: "Z = 45 · catalytic converters, most precious", protons: 45, neutrons: 58, electrons: 45 },
  { id: "pd", title: "Build Palladium", hint: "Z = 46 · absorbs 900× its volume of H₂", protons: 46, neutrons: 60, electrons: 46 },
  { id: "cd", title: "Build Cadmium", hint: "Z = 48 · yellow pigment, rechargeable batteries", protons: 48, neutrons: 64, electrons: 48 },
  { id: "in", title: "Build Indium", hint: "Z = 49 · touchscreen oxide (ITO)", protons: 49, neutrons: 66, electrons: 49 },
  { id: "sn", title: "Build Tin", hint: "Z = 50 · solder & tin cans", protons: 50, neutrons: 69, electrons: 50 },
  { id: "sb", title: "Build Antimony", hint: "Z = 51 · flame retardants", protons: 51, neutrons: 71, electrons: 51 },
  { id: "te", title: "Build Tellurium", hint: "Z = 52 · solar panels & CDs", protons: 52, neutrons: 76, electrons: 52 },
  { id: "xe", title: "Build Xenon", hint: "Z = 54 · bright car headlights", protons: 54, neutrons: 77, electrons: 54 },
  { id: "cs", title: "Build Cesium", hint: "Z = 55 · defines the SI second", protons: 55, neutrons: 78, electrons: 55 },
  { id: "ba", title: "Build Barium", hint: "Z = 56 · green fireworks & barium meals", protons: 56, neutrons: 82, electrons: 56 },
  { id: "la", title: "Build Lanthanum", hint: "Z = 57 · camera lenses, hybrid batteries", protons: 57, neutrons: 82, electrons: 57 },
  { id: "ce", title: "Build Cerium", hint: "Z = 58 · self-cleaning oven coatings", protons: 58, neutrons: 82, electrons: 58 },
  { id: "nd", title: "Build Neodymium", hint: "Z = 60 · strongest permanent magnets", protons: 60, neutrons: 82, electrons: 60 },
  { id: "eu", title: "Build Europium", hint: "Z = 63 · red/blue phosphors in screens", protons: 63, neutrons: 89, electrons: 63 },
  { id: "gd", title: "Build Gadolinium", hint: "Z = 64 · MRI contrast agent", protons: 64, neutrons: 93, electrons: 64 },
  { id: "w", title: "Build Tungsten", hint: "Z = 74 · highest melting point, bulb filaments", protons: 74, neutrons: 110, electrons: 74 },
  { id: "re", title: "Build Rhenium", hint: "Z = 75 · jet engine turbine blades", protons: 75, neutrons: 111, electrons: 75 },
  { id: "os", title: "Build Osmium", hint: "Z = 76 · densest element, fountain pen tips", protons: 76, neutrons: 116, electrons: 76 },
  { id: "ir", title: "Build Iridium", hint: "Z = 77 · most corrosion-resistant, asteroid marker", protons: 77, neutrons: 115, electrons: 77 },
  { id: "pt", title: "Build Platinum", hint: "Z = 78 · precious catalyst in car exhausts", protons: 78, neutrons: 117, electrons: 78 },
  { id: "au", title: "Build Gold", hint: "Z = 79 · the timeless symbol of wealth", protons: 79, neutrons: 118, electrons: 79 },
  { id: "hg", title: "Build Mercury", hint: "Z = 80 · only liquid metal at room temp", protons: 80, neutrons: 121, electrons: 80 },
  { id: "tl", title: "Build Thallium", hint: "Z = 81 · infrared detectors, deadly poison", protons: 81, neutrons: 123, electrons: 81 },
  { id: "pb", title: "Build Lead", hint: "Z = 82 · dense, soft, car batteries", protons: 82, neutrons: 125, electrons: 82 },
  { id: "bi", title: "Build Bismuth", hint: "Z = 83 · rainbow stair-step crystals", protons: 83, neutrons: 126, electrons: 83 },
  { id: "po", title: "Build Polonium-210", hint: "Z = 84 · radioactive, used by Curie", protons: 84, neutrons: 126, electrons: 84 },
  { id: "rn", title: "Build Radon-222", hint: "Z = 86 · radioactive noble gas in basements", protons: 86, neutrons: 136, electrons: 86 },
  { id: "ra", title: "Build Radium-226", hint: "Z = 88 · Marie Curie's glowing element", protons: 88, neutrons: 138, electrons: 88 },
  { id: "ac", title: "Build Actinium", hint: "Z = 89 · glows blue, opens actinide series", protons: 89, neutrons: 138, electrons: 89 },
  { id: "pa", title: "Build Protactinium", hint: "Z = 91 · rare radioactive actinide", protons: 91, neutrons: 140, electrons: 91 },
  { id: "np", title: "Build Neptunium-237", hint: "Z = 93 · first synthetic transuranium", protons: 93, neutrons: 144, electrons: 93 },
  { id: "am", title: "Build Americium-241", hint: "Z = 95 · in household smoke detectors", protons: 95, neutrons: 146, electrons: 95 },
  { id: "cm", title: "Build Curium-247", hint: "Z = 96 · powers Mars rovers", protons: 96, neutrons: 151, electrons: 96 },
  { id: "cf", title: "Build Californium-251", hint: "Z = 98 · portable neutron source", protons: 98, neutrons: 153, electrons: 98 },
  { id: "cl2-ion", title: "Build an O²⁻ ion", hint: "Oxygen that gained two electrons · oxide ion", protons: 8, neutrons: 8, electrons: 10 },
  { id: "n3-ion", title: "Build an N³⁻ ion", hint: "Nitride ion · gained three electrons", protons: 7, neutrons: 7, electrons: 10 },
  { id: "p3-ion", title: "Build a P³⁻ ion", hint: "Phosphide ion · gained three electrons", protons: 15, neutrons: 16, electrons: 18 },
  { id: "be2-ion", title: "Build a Be²⁺ ion", hint: "Beryllium(II) · lost two electrons", protons: 4, neutrons: 5, electrons: 2 },
  { id: "b3-ion", title: "Build a B³⁺ ion", hint: "Boron(III) · lost three electrons", protons: 5, neutrons: 6, electrons: 2 },
  { id: "si4-ion", title: "Build a Si⁴⁺ ion", hint: "Silicon(IV) · lost four electrons", protons: 14, neutrons: 14, electrons: 10 },
  { id: "c13-iso", title: "Build Carbon-13 isotope", hint: "Z = 6, 7 neutrons · used in NMR spectroscopy", protons: 6, neutrons: 7, electrons: 6 },
  { id: "na23-iso", title: "Build Sodium-23 isotope", hint: "Z = 11, 12 neutrons · only stable Na isotope", protons: 11, neutrons: 12, electrons: 11 },
  { id: "fe56-iso", title: "Build Iron-56 isotope", hint: "Z = 26, 30 neutrons · most abundant Fe isotope", protons: 26, neutrons: 30, electrons: 26 },
  { id: "u234-iso", title: "Build Uranium-234", hint: "Z = 92, 142 neutrons · trace in natural U", protons: 92, neutrons: 142, electrons: 92 },
  { id: "pu240-iso", title: "Build Plutonium-240", hint: "Z = 94, 146 neutrons · spontaneous fission", protons: 94, neutrons: 146, electrons: 94 },
];

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Distribute electrons into shells in order [2,8,18,32,32,18,8]. */
function computeShells(electrons: number): number[] {
  const shells: number[] = [];
  let rem = Math.max(0, electrons);
  for (const cap of SHELL_CAPS) {
    if (rem <= 0) break;
    const take = Math.min(cap, rem);
    shells.push(take);
    rem -= take;
  }
  // Overflow past shell 7 — dump into last shell so the violation warning shows.
  if (rem > 0) {
    if (shells.length === 0) shells.push(rem);
    else shells[shells.length - 1] += rem;
  }
  return shells;
}

function findOctetViolation(
  shells: number[]
): { shell: number; count: number; max: number } | null {
  for (let i = 0; i < shells.length; i++) {
    const cap = SHELL_CAPS[i] ?? 0;
    if (shells[i] > cap) {
      return { shell: i + 1, count: shells[i], max: cap };
    }
  }
  return null;
}

/** Rough isotope stability heuristic (band of stability). */
function isIsotopeStable(protons: number, neutrons: number): boolean {
  if (protons === 0) return false;
  const tol = protons <= 20 ? protons * 0.6 + 2 : protons * 0.6 + 6;
  return Math.abs(neutrons - protons) <= tol;
}

const SUP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
};

function chargeInfo(
  protons: number,
  electrons: number
): {
  label: string;
  superscript: string;
  tone: "neutral" | "positive" | "negative";
} {
  const diff = protons - electrons;
  if (diff === 0) {
    return { label: "Neutral atom", superscript: "", tone: "neutral" };
  }
  const sign = diff > 0 ? "⁺" : "⁻";
  const numStr = String(Math.abs(diff));
  const sup =
    (numStr === "1" ? "" : numStr.split("").map((d) => SUP[d]).join("")) + sign;
  return {
    label: diff > 0 ? "Cation (positive ion)" : "Anion (negative ion)",
    superscript: sup,
    tone: diff > 0 ? "positive" : "negative",
  };
}

// ─── Component ──────────────────────────────────────────────────────────────

export function BuildAnAtom() {
  const { addXp, grantAtoms, recordAtomBuilt, awardBadge, atomsBuilt } = useGame();
  const [counts, setCounts] = useState<Record<ParticleId, number>>({
    proton: 0,
    neutron: 0,
    electron: 0,
  });
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [completed, setCompleted] = useState<string[]>([]);
  const [justSucceeded, setJustSucceeded] = useState(false);

  const protons = counts.proton;
  const neutrons = counts.neutron;
  const electrons = counts.electron;

  const shells = useMemo(() => computeShells(electrons), [electrons]);
  const element = useMemo(
    () => (protons > 0 ? getElement(protons) : undefined),
    [protons]
  );
  const octetViolation = useMemo(() => findOctetViolation(shells), [shells]);
  const isotopeStable = useMemo(
    () => isIsotopeStable(protons, neutrons),
    [protons, neutrons]
  );
  const valence = shells.length ? shells[shells.length - 1] : 0;
  const charge = chargeInfo(protons, electrons);
  const nucleusColor = element?.color ?? "#22d3b5";

  const challenge = CHALLENGES[challengeIndex];
  const total = protons + neutrons + electrons;
  const isEmpty = total === 0;

  const add = (id: ParticleId, delta: number) => {
    setCounts((c) => ({ ...c, [id]: Math.max(0, c[id] + delta) }));
    if (justSucceeded) setJustSucceeded(false);
  };

  const reset = () => {
    setCounts({ proton: 0, neutron: 0, electron: 0 });
    setJustSucceeded(false);
  };

  const checkChallenge = () => {
    const matchP = protons === challenge.protons;
    const matchE = electrons === challenge.electrons;
    const matchN = Math.abs(neutrons - challenge.neutrons) <= 1;
    if (matchP && matchE && matchN) {
      if (!completed.includes(challenge.id)) {
        setCompleted((c) => [...c, challenge.id]);
        // Award octet-master badge when a full-octet challenge is solved.
        if (challenge.id === "neon") awardBadge("octet-master");
      }
      setJustSucceeded(true);
      recordAtomBuilt();
      addXp(40);
      grantAtoms(20);
      toast.success("Challenge complete!", {
        description: `${challenge.title} · +40 XP · +20 Atoms`,
        icon: <CheckCircle2 className="h-4 w-4" />,
      });
    } else {
      const issues: string[] = [];
      if (!matchP) issues.push(`protons ${protons}/${challenge.protons}`);
      if (!matchN) issues.push(`neutrons ${neutrons}/${challenge.neutrons}`);
      if (!matchE) issues.push(`electrons ${electrons}/${challenge.electrons}`);
      toast.error("Not quite — keep tweaking!", {
        description: `Mismatch: ${issues.join(" · ")}`,
      });
    }
  };

  const nextChallenge = () => {
    setChallengeIndex((i) => (i + 1) % CHALLENGES.length);
    setJustSucceeded(false);
    reset();
  };

  const selectChallenge = (i: number) => {
    setChallengeIndex(i);
    setJustSucceeded(false);
  };

  return (
    <section
      className="space-y-5"
    >
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge
              variant="outline"
              className="gap-1.5 border-primary/40 bg-primary/10 text-primary"
            >
              <Atom className="h-3 w-3" /> Module B
            </Badge>
            <Badge
              variant="outline"
              className="gap-1.5 border-amber-400/40 bg-amber-400/10 text-amber-300"
            >
              <Trophy className="h-3 w-3" /> {completed.length}/{CHALLENGES.length} solved
            </Badge>
          </div>
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            Build-an-Atom Lab
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Forge atoms from protons, neutrons and electrons. Watch the 3D Bohr
            model update live, check stability, and beat the challenges.
          </p>
        </div>
        <Button variant="outline" onClick={reset} disabled={isEmpty}>
          <RotateCcw className="mr-1.5 h-4 w-4" /> Reset atom
        </Button>
      </header>

      {/* Main grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* LEFT — 3D preview */}
        <div
        >
          <Card className="overflow-hidden border-border/60 bg-card/60 p-0 rounded-2xl">
            <div className="relative h-72 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 sm:h-96 lg:h-[28rem]">
              <BohrModel
                shells={shells}
                protons={protons}
                neutrons={neutrons}
                nucleusColor={nucleusColor}
                electronColor="#5eead4"
                autoRotate
                className="h-full w-full"
              />

              {/* Overlay: element identity */}
              <div className="pointer-events-none absolute left-4 top-4 flex flex-col gap-1">
                
                  {element ? (
                    <div
                      key={`el-${element.z}`}
                    >
                      <span className="text-5xl font-black text-white drop-shadow sm:text-6xl">
                        {element.symbol}
                        {charge.superscript && (
                          <span className="align-super text-2xl text-amber-300 sm:text-3xl">
                            {charge.superscript}
                          </span>
                        )}
                      </span>
                      <div className="mt-0.5 text-sm font-medium text-white/80">
                        #{element.z} · {element.name}
                      </div>
                    </div>
                  ) : (
                    <div
                      key="empty"
                    >
                      <span className="text-2xl font-bold text-white/60">
                        No nucleus yet
                      </span>
                      <div className="text-xs text-white/50">
                        add protons &amp; neutrons to begin
                      </div>
                    </div>
                  )}
                
              </div>

              {/* Overlay: particle counts (top-right) */}
              <div className="pointer-events-none absolute right-3 top-3 flex flex-col items-end gap-1.5">
                {PARTICLES.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-1.5 rounded-full bg-black/40 px-2.5 py-1 backdrop-blur"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: p.color, boxShadow: `0 0 6px ${p.color}` }}
                    />
                    <span className="text-[11px] font-semibold tabular-nums text-white/90">
                      {counts[p.id]} {p.symbol}
                    </span>
                  </div>
                ))}
              </div>

              {/* Overlay: hint bar (bottom) */}
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-3 py-1 text-[10px] text-white/70 backdrop-blur">
                drag to rotate · scroll to zoom
              </div>

              {/* Empty state overlay */}
              
                {isEmpty && (
                  <div
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <div className="rounded-xl border border-white/10 bg-black/30 px-4 py-2 text-center text-xs text-white/70 backdrop-blur">
                      <Sparkles className="mx-auto mb-1 h-4 w-4 text-primary" />
                      Add particles to begin building your atom
                    </div>
                  </div>
                )}
              
            </div>
          </Card>
        </div>

        {/* RIGHT — controls + feedback + challenges */}
        <div className="space-y-5">
          {/* Particle palette */}
          <Card className="border-border/60 bg-card/60 rounded-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <CircleDot className="h-4 w-4 text-primary" />
                Particle Palette
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {PARTICLES.map((p) => (
                <ParticleStepper
                  key={p.id}
                  particle={p}
                  count={counts[p.id]}
                  onAdd={() => add(p.id, 1)}
                  onRemove={() => add(p.id, -1)}
                />
              ))}
            </CardContent>
          </Card>

          {/* Feedback panel */}
          <Card className="border-border/60 bg-card/60 rounded-2xl">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Layers className="h-4 w-4 text-amber-300" />
                Live Feedback
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Element identity + charge */}
              <div className="grid grid-cols-2 gap-2">
                <FeedbackStat
                  icon={Atom}
                  label="Element"
                  value={
                    element
                      ? `${element.symbol} · ${element.name}`
                      : "No nucleus yet"
                  }
                  sub={element ? `Atomic #${element.z}` : "add protons"}
                  accent
                />
                <FeedbackStat
                  icon={Zap}
                  label="Charge"
                  value={
                    charge.superscript
                      ? `${element?.symbol ?? "?"}${charge.superscript}`
                      : "Atom"
                  }
                  sub={charge.label}
                  tone={
                    charge.tone === "positive"
                      ? "text-amber-300"
                      : charge.tone === "negative"
                      ? "text-sky-300"
                      : "text-primary"
                  }
                />
                <FeedbackStat
                  icon={Layers}
                  label="Valence e⁻"
                  value={`${valence}`}
                  sub={shells.length ? `shell ${shells.length}` : "no shells"}
                  tone="text-amber-300"
                />
                <FeedbackStat
                  icon={Target}
                  label="Mass ≈"
                  value={`${protons + neutrons}u`}
                  sub={`${protons}p + ${neutrons}n`}
                />
              </div>

              {/* Shell chips */}
              <div>
                <div className="mb-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                  Electron shells
                </div>
                {shells.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No electrons orbiting yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {shells.map((c, i) => {
                      const isLast = i === shells.length - 1;
                      const over = c > (SHELL_CAPS[i] ?? 0);
                      return (
                        <div
                          key={`${i}-${c}`}
                          className={cn(
                            "flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums",
                            over
                              ? "border-amber-400/50 bg-amber-400/10 text-amber-300"
                              : isLast
                              ? "border-amber-400/40 bg-amber-400/5 text-amber-200"
                              : "border-border/60 bg-background/40 text-foreground"
                          )}
                          title={
                            over
                              ? `Shell ${i + 1} exceeds capacity of ${SHELL_CAPS[i] ?? 0}`
                              : `Shell ${i + 1} · capacity ${SHELL_CAPS[i] ?? 0}`
                          }
                        >
                          <span className="text-[10px] text-muted-foreground">
                            K{i + 1}
                          </span>
                          {c}
                          {isLast && !over && (
                            <span className="text-[9px] text-amber-300">
                              valence
                            </span>
                          )}
                          {over && (
                            <AlertTriangle className="h-3 w-3 text-amber-400" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Stability */}
              <StabilityStatus
                isEmpty={isEmpty}
                octetViolation={octetViolation}
                isotopeStable={isotopeStable}
              />
            </CardContent>
          </Card>

          {/* Challenge mode */}
          <Card
            className={cn(
              "rounded-2xl border transition-colors",
              justSucceeded
                ? "border-emerald-400/60 bg-emerald-500/5"
                : "border-border/60 bg-card/60"
            )}
          >
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Target className="h-4 w-4 text-primary" />
                  Challenge {challengeIndex + 1} of {CHALLENGES.length}
                </CardTitle>
                <Badge
                  variant="outline"
                  className="gap-1 border-primary/30 text-primary"
                >
                  <Trophy className="h-3 w-3" /> {completed.length}/{CHALLENGES.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div
                key={challenge.id}
                className="rounded-xl border border-border/60 bg-background/40 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold leading-snug">
                      {challenge.title}
                    </h4>
                    <p className="text-xs text-muted-foreground">{challenge.hint}</p>
                  </div>
                  {completed.includes(challenge.id) && (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <TargetChip label="p" value={challenge.protons} color="#ff5a3c" />
                  <TargetChip label="n" value={challenge.neutrons} color="#cfd3da" />
                  <TargetChip label="e" value={challenge.electrons} color="#5eead4" />
                </div>
              </div>

              <Progress
                value={(completed.length / CHALLENGES.length) * 100}
                className="h-1.5"
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  className="flex-1"
                  onClick={checkChallenge}
                  disabled={isEmpty}
                >
                  <CheckCircle2 className="mr-1.5 h-4 w-4" /> Check build
                </Button>
                
                  {justSucceeded && (
                    <div
                    >
                      <Button variant="secondary" onClick={nextChallenge}>
                        Next <ChevronRight className="ml-1 h-4 w-4" />
                      </Button>
                    </div>
                  )}
                
              </div>

              {/* Challenge list */}
              <div className="flex flex-wrap gap-1.5">
                {CHALLENGES.map((c, i) => {
                  const done = completed.includes(c.id);
                  const active = i === challengeIndex;
                  return (
                    <button
                      key={c.id}
                      onClick={() => selectChallenge(i)}
                      aria-label={`Go to challenge ${i + 1}: ${c.title}`}
                      className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-md border text-[11px] font-bold tabular-nums transition-colors",
                        active
                          ? "border-primary bg-primary text-primary-foreground"
                          : done
                          ? "border-emerald-400/50 bg-emerald-500/10 text-emerald-300"
                          : "border-border/60 bg-background/40 text-muted-foreground hover:border-primary/40"
                      )}
                    >
                      {done ? "✓" : i + 1}
                    </button>
                  );
                })}
              </div>

              <p className="text-[11px] text-muted-foreground">
                Solve challenges to earn{" "}
                <span className="font-semibold text-primary">+40 XP</span> and{" "}
                <span className="font-semibold text-amber-300">+20 Atoms</span>{" "}
                each. Atoms built so far:{" "}
                <span className="font-semibold text-foreground">
                  {atomsBuilt}
                </span>
                .
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function ParticleStepper({
  particle,
  count,
  onAdd,
  onRemove,
}: {
  particle: Particle;
  count: number;
  onAdd: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/40 p-3">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className="h-6 w-6 shrink-0 rounded-full"
          style={{
            background: particle.color,
            boxShadow: `0 0 14px ${particle.color}66, inset 0 -2px 4px rgba(0,0,0,0.3)`,
          }}
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-semibold">{particle.name}</span>
            <span className="text-[11px] text-muted-foreground">
              {particle.symbol}
            </span>
          </div>
          <div className="truncate text-[11px] text-muted-foreground">
            {particle.desc}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1.5">
        <Button
          size="icon"
          variant="outline"
          onClick={onRemove}
          disabled={count === 0}
          aria-label={`Remove ${particle.name}`}
          className="h-8 w-8"
        >
          <Minus className="h-4 w-4" />
        </Button>
        <span
          key={count}
          className="w-8 text-center text-lg font-bold tabular-nums"
        >
          {count}
        </span>
        <Button
          size="icon"
          onClick={onAdd}
          aria-label={`Add ${particle.name}`}
          className="h-8 w-8"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function FeedbackStat({
  icon: Icon,
  label,
  value,
  sub,
  accent,
  tone,
}: {
  icon: typeof Atom;
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
  tone?: string;
}) {
  return (
    <div className="rounded-lg border border-border/60 bg-background/40 p-2.5">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div
        className={cn(
          "mt-0.5 truncate text-sm font-bold",
          tone ?? (accent ? "text-primary" : "text-foreground")
        )}
      >
        {value}
      </div>
      {sub && (
        <div className="truncate text-[10px] text-muted-foreground">{sub}</div>
      )}
    </div>
  );
}

function TargetChip({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="flex items-center gap-1.5 rounded-md border border-border/60 bg-background/40 px-2 py-1 text-xs">
      <span
        className="h-2 w-2 rounded-full"
        style={{ background: color, boxShadow: `0 0 6px ${color}88` }}
      />
      <span className="font-bold tabular-nums">{value}</span>
      <span className="text-muted-foreground">{label}</span>
    </div>
  );
}

function StabilityStatus({
  isEmpty,
  octetViolation,
  isotopeStable,
}: {
  isEmpty: boolean;
  octetViolation: { shell: number; count: number; max: number } | null;
  isotopeStable: boolean;
}) {
  return (
    <div className="space-y-1.5">
      {isEmpty && (
        <StabilityRow
          tone="muted"
          icon={Sparkles}
          title="Awaiting particles"
          desc="Add protons, neutrons and electrons to see real-time chemistry."
        />
      )}
      {!isEmpty && octetViolation && (
        <StabilityRow
          tone="amber"
          icon={AlertTriangle}
          title={`Shell ${octetViolation.shell} overloaded!`}
          desc={`Max ${octetViolation.max} electrons — you placed ${octetViolation.count}. Move electrons to the next shell.`}
        />
      )}
      {!isEmpty && !isotopeStable && (
        <StabilityRow
          tone="rose"
          icon={AlertTriangle}
          title="Unstable isotope — this nucleus would decay!"
          desc="The proton/neutron ratio is outside the band of stability."
        />
      )}
      {!isEmpty && isotopeStable && !octetViolation && (
        <StabilityRow
          tone="emerald"
          icon={ShieldCheck}
          title="Stable atom ✓"
          desc="Nucleus is balanced and shells are within capacity."
        />
      )}
    </div>
  );
}

function StabilityRow({
  tone,
  icon: Icon,
  title,
  desc,
}: {
  tone: "amber" | "rose" | "emerald" | "muted";
  icon: typeof ShieldCheck;
  title: string;
  desc: string;
}) {
  const styles: Record<
    typeof tone,
    { border: string; bg: string; iconWrap: string; iconText: string }
  > = {
    amber: {
      border: "border-amber-400/40",
      bg: "bg-amber-400/10",
      iconWrap: "bg-amber-400/20",
      iconText: "text-amber-300",
    },
    rose: {
      border: "border-rose-500/40",
      bg: "bg-rose-500/10",
      iconWrap: "bg-rose-500/20",
      iconText: "text-rose-300",
    },
    emerald: {
      border: "border-emerald-400/40",
      bg: "bg-emerald-400/10",
      iconWrap: "bg-emerald-400/20",
      iconText: "text-emerald-300",
    },
    muted: {
      border: "border-border/60",
      bg: "bg-background/40",
      iconWrap: "bg-muted",
      iconText: "text-muted-foreground",
    },
  };
  const s = styles[tone];
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border p-2.5",
        s.border,
        s.bg
      )}
    >
      <div
        className={cn(
          "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
          s.iconWrap,
          s.iconText
        )}
      >
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold leading-tight">{title}</div>
        <div className="text-[11px] text-muted-foreground">{desc}</div>
      </div>
    </div>
  );
}
