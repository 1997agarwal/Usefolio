import { BRANDS, type Brand } from "../data/brands";
import { ROUTINE_STEPS } from "../data/routines";

export interface WatchItem {
  ticker: string;
  company: string;
  brands: Brand[]; // which of your products lead here
  reasons: string[]; // routine choices that led here, e.g. "Toothpaste"
  stepIds: string[]; // routine steps that led here; empty when it was only added from search
}

// A company added from search is saved with the picks as "add:<brand id>", next to the routine options.
export const addedPick = (brand: Brand) => `add:${brand.id}`;
export const isAdded = (pick: string) => pick.startsWith("add:");
export const addedBrands = (picks: string[]): Brand[] => BRANDS.filter((b) => picks.includes(addedPick(b)));

// Add a company, or take out one that was added. Routine options are never touched here.
export function toggleAdded(picks: string[], brand: Brand): string[] {
  const same = addedBrands(picks).filter((b) => b.ticker === brand.ticker).map(addedPick);
  return same.length > 0 ? picks.filter((p) => !same.includes(p)) : [...picks, addedPick(brand)];
}

// Map each selected routine option to the stocks behind it, then group by ticker.
export function buildWatchlist(selectedOptionIds: string[]): WatchItem[] {
  const brandsById = new Map(BRANDS.map((b) => [b.id, b]));
  const items = new Map<string, WatchItem>();

  for (const step of ROUTINE_STEPS) {
    for (const option of step.options) {
      if (!selectedOptionIds.includes(option.id)) continue;
      for (const brandId of option.brandIds) {
        const brand = brandsById.get(brandId);
        if (!brand) continue; // a typo in routines.ts should not crash the app
        const item =
          items.get(brand.ticker) ??
          { ticker: brand.ticker, company: brand.company, brands: [], reasons: [], stepIds: [] };
        if (!item.brands.some((b) => b.id === brand.id)) item.brands.push(brand);
        if (!item.reasons.includes(option.label)) item.reasons.push(option.label);
        if (!item.stepIds.includes(step.id)) item.stepIds.push(step.id);
        items.set(brand.ticker, item);
      }
    }
  }

  for (const brand of addedBrands(selectedOptionIds)) {
    const item = items.get(brand.ticker);
    if (!item) items.set(brand.ticker, { ticker: brand.ticker, company: brand.company, brands: [brand], reasons: [], stepIds: [] });
    else if (!item.brands.some((b) => b.id === brand.id)) item.brands.push(brand);
  }

  // Most connected to your life first.
  return [...items.values()].sort(
    (a, b) => b.reasons.length - a.reasons.length || a.company.localeCompare(b.company),
  );
}
