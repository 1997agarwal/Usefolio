// Turns the competitor names in brands.ts into listed companies, using an explicit table.
// There is no fuzzy matching on purpose: it once compared a telecom company with a credit card company.

import type { Brand } from "../data/brands";
import { COMPETITOR_LISTINGS } from "../data/competitors";

export interface ListedCompetitor {
  ticker: string;
  company: string;
  knownAs: string[]; // the names a customer would recognise, e.g. "Pepsodent"
}

export interface Competitors {
  listed: ListedCompetitor[];
  other: string[]; // no share to look at: unlisted, listed abroad, or not on NSE
}

export function competitorsFor(ticker: string, brands: Brand[]): Competitors {
  const listed = new Map<string, ListedCompetitor>();
  const other = new Set<string>();
  for (const name of brands.flatMap((b) => b.competitors)) {
    const hit = COMPETITOR_LISTINGS[name];
    if (!hit) {
      other.add(name);
      continue;
    }
    if (hit.ticker === ticker) continue; // a company is not its own competitor
    const label = name.replace(/\s*\(.*?\)/g, "");
    const entry = listed.get(hit.ticker) ?? { ...hit, knownAs: [] };
    if (!entry.knownAs.includes(label)) entry.knownAs.push(label);
    listed.set(hit.ticker, entry);
  }
  return { listed: [...listed.values()], other: [...other] };
}
