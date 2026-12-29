import { BRANDS, type Brand } from "../data/brands";
import { ROUTINE_STEPS } from "../data/routines";

export interface WatchItem {
  ticker: string;
  company: string;
  brands: Brand[]; // which of your products lead here
  reasons: string[]; // routine choices that led here, e.g. "Toothpaste"
  stepIds: string[]; // routine steps that led here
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

  // Most connected to your life first.
  return [...items.values()].sort(
    (a, b) => b.reasons.length - a.reasons.length || a.company.localeCompare(b.company),
  );
}
