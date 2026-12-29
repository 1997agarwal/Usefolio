// Starter packs: a guess at the PRODUCTS someone uses, based on their life. Each pack is a list of
// routine options (routines.ts), so it stays fully editable.
// Never use a persona to say which shares suit a person. That would be investment advice.

export type Work = "student" | "corporate" | "business";
export type Home = "single" | "married";

export interface Persona {
  work: Work;
  home?: Home; // optional: the user may prefer not to say
  kids?: boolean;
}

export const WORK_OPTIONS: { id: Work; label: string; emoji: string }[] = [
  { id: "student", label: "College student", emoji: "🎓" },
  { id: "corporate", label: "Corporate employee", emoji: "💼" },
  { id: "business", label: "Business owner", emoji: "🏪" },
];

const BY_WORK: Record<Work, string[]> = {
  student: ["m-toothpaste", "m-soap-shampoo", "m-coffee", "n-food-app", "n-pizza", "n-cold-drink", "e-mobile", "d-upi", "d-music", "x-trains"],
  corporate: ["m-toothpaste", "m-soap-shampoo", "m-coffee", "n-food-app", "e-mobile", "e-fashion", "d-bank", "d-credit-card", "d-upi", "x-flights"],
  business: ["m-toothpaste", "m-soap-shampoo", "m-tea", "e-car", "e-mobile", "d-bank", "d-upi", "d-loan", "x-flights", "x-hotels"],
};
const MARRIED = ["e-groceries", "e-watch-jewel", "d-insurance"];
const KIDS = ["m-biscuits", "n-snacks", "e-groceries", "d-insurance", "d-tv", "x-medicines"];

export function packFor(p: Persona): string[] {
  return [...new Set([...BY_WORK[p.work], ...(p.home === "married" ? MARRIED : []), ...(p.kids ? KIDS : [])])];
}

export function packName(p: Persona): string {
  const work = { student: "Campus life", corporate: "Corporate life", business: "Own boss" }[p.work];
  const home = p.kids ? "with kids" : p.home === "married" ? "married" : p.home === "single" ? "single" : "";
  return home ? `${work}, ${home}` : work;
}
