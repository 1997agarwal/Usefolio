import { BRANDS, type Brand, type CategoryId } from "../data/brands";

// Brands that match what someone typed. A brand name that starts with it comes first, then A to Z.
export function searchBrands(query: string, category: "all" | CategoryId = "all"): Brand[] {
  const q = query.trim().toLowerCase();
  const starts = (b: Brand) => (q && b.brand.toLowerCase().startsWith(q) ? 0 : 1);
  return BRANDS.filter(
    (b) =>
      (category === "all" || b.category === category) &&
      [b.brand, b.company, b.ticker, b.whatYouUse].some((text) => text.toLowerCase().includes(q)),
  ).sort((a, b) => starts(a) - starts(b) || a.brand.localeCompare(b.brand));
}
