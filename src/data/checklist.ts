// A short list of things a beginner can tick as "I checked this" on any company.
// It records what the user looked at, nothing more: no score, no total, no verdict (AGENTS.md section 1).
// The app must never tick these for the user.

export const CHECKLIST_QUESTIONS = [
  {
    id: "profit",
    label: "Profit trend",
    hint: "I looked at the last few years of profit next to revenue.",
  },
  {
    id: "debt",
    label: "Debt in context",
    hint: "I checked debt-to-equity, and whether this is a bank, insurer or lender.",
  },
  {
    id: "valuation",
    label: "Price vs. profit (P/E)",
    hint: "I compared the P/E with listed rivals in the same space.",
  },
  {
    id: "risks",
    label: "What could go wrong",
    hint: "I read any cautions and what else the company sells.",
  },
] as const;

export type ChecklistId = (typeof CHECKLIST_QUESTIONS)[number]["id"];

export interface ChecklistQuestion {
  id: ChecklistId;
  label: string;
  hint: string;
}

const IDS = new Set<string>(CHECKLIST_QUESTIONS.map((q) => q.id));

// Saved profiles are plain JSON, so drop any id this version does not know.
export function knownChecks(ids: readonly string[] | undefined): ChecklistId[] {
  return [...new Set(ids ?? [])].filter((id): id is ChecklistId => IDS.has(id));
}
