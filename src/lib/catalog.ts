import { BRANDS, type Brand, type CategoryId } from "../data/brands";

// Brands that match what someone typed. First those with a brand name word that starts with it,
// then a company name or ticker that does, then the rest. A to Z within each.
export function searchBrands(query: string, category: "all" | CategoryId = "all"): Brand[] {
  const q = query.trim().toLowerCase();
  const wordStarts = (text: string) => ` ${text.toLowerCase()}`.includes(` ${q}`);
  const rank = (b: Brand) => (!q || wordStarts(b.brand) ? 0 : wordStarts(b.company) || wordStarts(b.ticker) ? 1 : 2);
  return BRANDS.filter(
    (b) =>
      (category === "all" || b.category === category) &&
      [b.brand, b.company, b.ticker, b.whatYouUse].some((text) => text.toLowerCase().includes(q)),
  ).sort((a, b) => rank(a) - rank(b) || a.brand.localeCompare(b.brand));
}
