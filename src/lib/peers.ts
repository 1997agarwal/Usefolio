// Turns the free-text competitor names in brands.ts into listed companies we have numbers for.
// Matching is by name only, so a competitor we cannot match is shown as "not tracked" rather than guessed.

import { BRANDS, type Brand } from "../data/brands";

export interface Competitors {
  listed: Brand[]; // competitors that are in our brand list (and so have numbers)
  other: string[]; // competitor names we could not match to a listed company
}

// "Pepsodent (HUL)" -> "pepsodent"; "Zomato (Eternal)" -> "zomato"
function norm(text: string): string {
  return text.replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

function aliasesOf(b: Brand): string[] {
  return [...b.brand.split(",").map(norm), norm(b.company)].filter((a) => a.length > 0);
}

function matches(competitor: string, b: Brand): boolean {
  const nc = norm(competitor);
  if (!nc) return false;
  return aliasesOf(b).some((a) => {
    if (a === nc) return true;
    // Short aliases like "ITC" or "Vi" only match exactly, so they do not hit unrelated names.
    if (a.length < 3) return false;
    return nc.includes(a) || a.includes(nc);
  });
}

export function competitorsFor(brand: Brand): Competitors {
  const listed = new Map<string, Brand>();
  const other: string[] = [];
  for (const name of brand.competitors) {
    const hit = BRANDS.find((b) => b.ticker !== brand.ticker && matches(name, b));
    if (hit) listed.set(hit.ticker, hit);
    else other.push(name);
  }
  return { listed: [...listed.values()], other };
}
