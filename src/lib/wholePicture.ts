// Pure helpers for the "Big picture" sheet (Phase 4D):
// industry mix of the user's routine, and look-back timing for the user's own notes.

import { CATEGORIES, type CategoryId } from "../data/brands";
import type { WatchItem } from "./watchlist";

export interface IndustrySlice {
  id: CategoryId;
  name: string;
  count: number;
  pct: number;
}

export interface IndustrySummary {
  totalCompanies: number;
  present: IndustrySlice[];
  missing: { id: CategoryId; name: string }[];
  top: IndustrySlice | null;
}

export function industryBreakdown(watchlist: WatchItem[]): IndustrySummary {
  const counts = new Map<CategoryId, number>();
  for (const item of watchlist) {
    const category = item.brands[0]?.category;
    if (!category) continue;
    counts.set(category, (counts.get(category) ?? 0) + 1);
  }
  const totalCompanies = [...counts.values()].reduce((a, b) => a + b, 0);
  const all = CATEGORIES.map((c) => {
    const count = counts.get(c.id) ?? 0;
    return {
      id: c.id,
      name: c.name,
      count,
      pct: totalCompanies > 0 ? (count / totalCompanies) * 100 : 0,
    };
  });
  const present = all.filter((s) => s.count > 0).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const missing = all.filter((s) => s.count === 0).map(({ id, name }) => ({ id, name }));
  return {
    totalCompanies,
    present,
    missing,
    top: present[0] ?? null,
  };
}

export type LookBackStage = "12m" | "6m" | "3m" | "recent" | "undated";

export interface LookBackNote {
  ticker: string;
  text: string;
  savedOn: string | null;
  ageDays: number | null;
  stage: LookBackStage;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDay(iso?: string): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const ms = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(ms) ? ms : null;
}

export function lookBackNotes(
  notes: Record<string, string> | undefined,
  noteDates: Record<string, string> | undefined,
  now: Date = new Date(),
): LookBackNote[] {
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const out: LookBackNote[] = [];

  for (const [ticker, rawText] of Object.entries(notes ?? {})) {
    const text = rawText.trim();
    if (!text) continue;
    const savedOn = noteDates?.[ticker] ?? null;
    const savedMs = parseDay(savedOn ?? undefined);
    const ageDays = savedMs != null ? Math.max(0, Math.floor((todayUtc - savedMs) / DAY_MS)) : null;

    let stage: LookBackStage = "undated";
    if (ageDays != null) {
      if (ageDays >= 365) stage = "12m";
      else if (ageDays >= 180) stage = "6m";
      else if (ageDays >= 90) stage = "3m";
      else stage = "recent";
    }
    out.push({ ticker, text, savedOn, ageDays, stage });
  }

  // Show oldest notes due for review first, then recent, then undated.
  const order: Record<LookBackStage, number> = { "12m": 0, "6m": 1, "3m": 2, recent: 3, undated: 4 };
  return out.sort((a, b) => order[a.stage] - order[b.stage] || (b.ageDays ?? -1) - (a.ageDays ?? -1) || a.ticker.localeCompare(b.ticker));
}
