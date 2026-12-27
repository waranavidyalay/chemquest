import { ELEMENTS, type ChemElement } from "./elements";

// Deterministic "element of the day" based on the day-of-year.
// Same element shown to all users on a given calendar day.
export function getElementOfDay(date = new Date()): ChemElement {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86400000);
  const idx = dayOfYear % ELEMENTS.length;
  return ELEMENTS[idx];
}

export function getDayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

// Motivational chemistry quotes (rotates daily)
const QUOTES: { text: string; author: string }[] = [
  { text: "Nothing in life is to be feared, it is only to be understood.", author: "Marie Curie" },
  { text: "Chemistry is necessarily an experimental science: its conclusions are drawn from data.", author: "Auguste Comte" },
  { text: "Every aspect of the world today — even politics and international relations — is affected by chemistry.", author: "Linus Pauling" },
  { text: "The meeting of two personalities is like the contact of two chemical substances: if there is any reaction, both are transformed.", author: "Carl Jung" },
  { text: "Chemistry can be a good and bad thing. Chemistry is good when you make love with it. Chemistry is bad when you make crack with it.", author: "Adam Sandler" },
  { text: "One atom of the element cannot be created, destroyed, or broken down.", author: "John Dalton" },
  { text: "The most exciting phrase to hear in science, the one that heralds new discoveries, is not 'Eureka!' but 'That's funny...'", author: "Isaac Asimov" },
  { text: "We think there is color, we think there is sweet, we think there is bitter, but in reality there are atoms and void.", author: "Democritus" },
];

export function getQuoteOfDay(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const dayOfYear = Math.floor(diff / 86400000);
  return QUOTES[dayOfYear % QUOTES.length];
}
