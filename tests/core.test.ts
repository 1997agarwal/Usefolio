// Offline unit tests for the data tables and plain-language helpers. Run with `npm test`.
// Vite's SSR build bundles this file (resolving extensionless imports), then Node's built-in runner runs it.
// It sits outside src/, so `npm run build` neither typechecks nor ships it.
import { test } from "node:test";
import assert from "node:assert/strict";

import { BRANDS } from "../src/data/brands";
import { COMPETITOR_LISTINGS } from "../src/data/competitors";
import { ROUTINE_STEPS } from "../src/data/routines";
import { LESSONS, LEVELS, STAND_IN_LESSONS } from "../src/data/lessons";
import { competitorsFor } from "../src/lib/peers";
import { addedPick, buildWatchlist, toggleAdded } from "../src/lib/watchlist";
import { cautionsFor, CYCLICAL_TICKERS, debtFor, formatCrore, isFinancial, FINANCIAL_TICKERS, yearEndLabel, type StockFundamentals } from "../src/lib/fundamentals";
import { clearDevice, currentTags, joinPicks, loadName, loadProfile, moveOldAccount, saveProfile } from "../src/lib/account";
import { accountsOpen } from "../src/lib/cloud";
import { searchBrands } from "../src/lib/catalog";
import { BUSINESS } from "../src/data/business";
import { SEGMENTS, segmentShares } from "../src/data/segments";
import { HEALTH } from "../src/data/lenders";
import { everyoneElse, OWNERS } from "../src/data/owners";
import { cashCheck, growthOf, splitText } from "../src/lib/business";
import { fmtDay } from "../src/lib/commodities";
import { COMPANY_NOTES, companyNoteFor, newListingNote, oneOffFor } from "../src/data/companyNotes";
import { rangePctChange, slicePriceRange } from "../src/lib/priceRange";
import { CHECKLIST_QUESTIONS, knownChecks } from "../src/data/checklist";
import { brandsInCategory, buildCompareRows } from "../src/lib/compare";
import { benchmarkCompare, impliedGrowth, maxDrawdown, sizeBand } from "../src/lib/risk";
import { CATEGORIES } from "../src/data/brands";
import { industryBreakdown, lookBackNotes } from "../src/lib/wholePicture";
import { COSTS_CHECKED_ON, DELIVERY_COSTS, SEBI_FO_STUDY, SEBI_LINKS } from "../src/data/wholePicture";

const allCompetitorNames = new Set(BRANDS.flatMap((b) => b.competitors));
const knownTickers = new Set([...BRANDS.map((b) => b.ticker), ...Object.values(COMPETITOR_LISTINGS).map((l) => l.ticker)]);

test("every competitors.ts key is a competitor name used in brands.ts", () => {
  const unused = Object.keys(COMPETITOR_LISTINGS).filter((name) => !allCompetitorNames.has(name));
  assert.deepEqual(unused, []);
});

test("every competitors.ts entry has a ticker and a company", () => {
  for (const [name, l] of Object.entries(COMPETITOR_LISTINGS)) {
    assert.match(l.ticker, /^[A-Z0-9&-]+$/, `bad ticker for ${name}`);
    assert.ok(l.company.trim(), `no company for ${name}`);
  }
});

test("peers: a company is never its own competitor, and unmapped names go to other", () => {
  for (const brand of BRANDS) {
    const { listed, other } = competitorsFor(brand.ticker, [brand]);
    assert.ok(listed.every((l) => l.ticker !== brand.ticker), `${brand.id} lists itself`);
    for (const name of brand.competitors) {
      if (!COMPETITOR_LISTINGS[name]) assert.ok(other.includes(name), `${name} missing from other`);
    }
  }
});

test("peers: names behind the same ticker are grouped into one entry", () => {
  const { listed } = competitorsFor("NONE", BRANDS);
  const tickers = listed.map((l) => l.ticker);
  assert.equal(new Set(tickers).size, tickers.length);
});

test("watchlist: grouped by ticker, with no repeated brands, reasons or steps", () => {
  const allIds = ROUTINE_STEPS.flatMap((s) => s.options.map((o) => o.id));
  const items = buildWatchlist([...allIds, ...allIds]); // duplicates in the input must not double up
  const tickers = items.map((i) => i.ticker);
  assert.equal(new Set(tickers).size, tickers.length);
  for (const item of items) {
    assert.equal(new Set(item.brands.map((b) => b.id)).size, item.brands.length);
    assert.equal(new Set(item.reasons).size, item.reasons.length);
    assert.equal(new Set(item.stepIds).size, item.stepIds.length);
    assert.ok(item.brands.every((b) => b.ticker === item.ticker));
  }
  assert.deepEqual(buildWatchlist([]), []);
  assert.deepEqual(buildWatchlist(["no-such-option"]), []);
});

test("formatCrore: sizes, losses, tiny losses and missing values", () => {
  assert.equal(formatCrore(500), "₹500 crore");
  assert.equal(formatCrore(4154), "₹4.2k crore");
  assert.equal(formatCrore(120000), "₹1.20 lakh crore");
  assert.equal(formatCrore(-500), "−₹500 crore");
  assert.equal(formatCrore(-4154), "−₹4.2k crore");
  assert.equal(formatCrore(-120000), "−₹1.20 lakh crore");
  assert.equal(formatCrore(-0.3), "₹0 crore");
  assert.equal(formatCrore(0), "₹0 crore");
  assert.equal(formatCrore(null), "not available");
  assert.equal(formatCrore(undefined), "not available");
});

const base: StockFundamentals = { ticker: "TEST" };
const has = (list: string[], text: string) => list.some((c) => c.includes(text));

test("cautionsFor: no data gives no cautions", () => {
  assert.deepEqual(cautionsFor(undefined), []);
  assert.deepEqual(cautionsFor(base), []);
});

test("cautionsFor: negative debt-to-equity, and ROE only when it is shown", () => {
  assert.ok(has(cautionsFor({ ...base, debtToEquity: -2 }), "debt-to-equity ratio is not meaningful"));
  assert.ok(!has(cautionsFor({ ...base, debtToEquity: -2 }), "return on equity"));
  assert.ok(has(cautionsFor({ ...base, debtToEquity: -2, returnOnEquity: 0.4 }), "return on equity can be misleading"));
  assert.ok(!has(cautionsFor({ ...base, debtToEquity: 0.5, returnOnEquity: 0.4 }), "return on equity"));
});

test("cautionsFor: profit swing vs. loss-to-profit turnaround", () => {
  const swing = cautionsFor({ ...base, netIncomeCrore: { "2025": 100, "2026": 300 } });
  assert.ok(has(swing, "Yearly profit changed by +200%"));
  const turnaround = cautionsFor({ ...base, netIncomeCrore: { "2025": -27384, "2026": 34552 } });
  assert.ok(has(turnaround, "moved from a loss to a profit"));
  assert.ok(!has(turnaround, "%"));
  const slump = cautionsFor({ ...base, netIncomeCrore: { "2025": 100, "2026": -33 } });
  assert.ok(has(slump, "from a profit to a loss") && !has(slump, "%"));
  assert.deepEqual(cautionsFor({ ...base, netIncomeCrore: { "2025": -10, "2026": -5 } }), []);
});

test("cautionsFor: very low and very high P/E", () => {
  assert.ok(has(cautionsFor({ ...base, peRatio: 3 }), "P/E this low"));
  assert.ok(has(cautionsFor({ ...base, peRatio: 150 }), "P/E this high"));
  assert.deepEqual(cautionsFor({ ...base, peRatio: 25 }), []);
});

test("cautionsFor: financial companies get the debt-to-equity note, others do not", () => {
  assert.ok(has(cautionsFor(base, "HDFCBANK"), "Banks, insurers and lenders"));
  assert.ok(!has(cautionsFor(base, "WESTLIFE"), "Banks, insurers and lenders"));
  assert.ok(!has(cautionsFor(base), "Banks, insurers and lenders"));
});

test("isFinancial: explicit list only, and every entry is a ticker the app knows", () => {
  for (const t of ["SBIN", "LICI", "BAJFINANCE", "SBICARD", "STARHEALTH"]) assert.ok(isFinancial(t), t);
  for (const t of ["WESTLIFE", "PAYTM", "BANK", "sbin", ""]) assert.ok(!isFinancial(t), t);
  assert.deepEqual([...FINANCIAL_TICKERS].filter((t) => !knownTickers.has(t)), []);
});

test("lessons: five terms, and three decoded still unlocks Money Basics", () => {
  assert.equal(LESSONS.length, 5);
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, 5);
  assert.equal(LEVELS.find((l) => l.at === 3)?.name, "Money Basics unlocked");
  assert.equal(LEVELS[LEVELS.length - 1].at, LESSONS.length);
});

test("fmtDay: a date-only string keeps its day west of UTC", () => {
  const before = process.env.TZ;
  process.env.TZ = "America/Los_Angeles";
  try {
    assert.match(fmtDay("2026-12-29"), /29/);
    assert.match(fmtDay("2026-12-29"), /2026/);
  } finally {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
});

test("company notes: keyed by known tickers, each with some text, and no judging words", () => {
  for (const [ticker, note] of Object.entries(COMPANY_NOTES)) {
    assert.ok(knownTickers.has(ticker), `${ticker} is not in brands.ts or competitors.ts`);
    const text = `${note.whatElse ?? ""} ${note.dataNote ?? ""} ${note.oneOff?.text ?? ""}`;
    assert.ok(text.trim() || note.listedOn, `${ticker} has no note`);
    assert.doesNotMatch(text, /\b(buy|sell|undervalued|overvalued|cheap|expensive)\b|%/i, `${ticker} note judges or quotes a share`);
  }
  assert.equal(companyNoteFor("ETERNAL"), COMPANY_NOTES.ETERNAL);
  assert.equal(companyNoteFor("NOPE"), undefined);
});

test("tags: old labels move to the new ones, unknown ones are dropped", () => {
  assert.deepEqual(currentTags({ A: "Buy", B: "Sell", C: "Hold", D: "Track", E: "Studying", F: "junk" }), {
    A: "Curious", B: "Not for me", C: "I own this", D: "Studying", E: "Studying",
  });
  assert.deepEqual(currentTags(undefined), {});
});

test("cautionsFor: P/E on the full year is quoted only when it differs a lot", () => {
  const d = { ...base, peRatio: 58, marketCapCrore: 58000, profitLast12mCrore: 1000, fiscalYearEnd: "2026-03-31" };
  const far = cautionsFor({ ...d, netIncomeCrore: { "2026": 12000 } });
  assert.ok(has(far, "Mar 2026") && has(far, "about 4.8"));
  assert.ok(!has(cautionsFor({ ...d, netIncomeCrore: { "2026": 1100 } }), "last 12 months"));
  assert.equal(yearEndLabel({ ...d, fiscalYearEnd: "2025-12-31" }), "Dec 2025");
  // Nestle India: sales for 2026, but profit only up to 2025. The older number must not get the newer date.
  assert.equal(yearEndLabel(d, "2025"), "Mar 2025");
});

test("cautionsFor: long-term rent is separated from borrowing", () => {
  const d = { ...base, debtToEquity: 11.15, leaseShareOfDebt: 0.98 };
  assert.ok(has(cautionsFor(d), "about 0.22"));
  assert.ok(!has(cautionsFor({ ...d, debtToEquity: 0.4 }), "rent"));
  assert.ok(!has(cautionsFor(d, "HDFCBANK"), "rent"));
});

test("cautionsFor: a loss-maker explains the missing P/E and gives sales growth", () => {
  const c = cautionsFor({ ...base, peRatio: null, profitLast12mCrore: -500, revenueCrore: { "2025": 1000, "2026": 1300 } });
  assert.ok(has(c, "no P/E") && has(c, "Sales grew 30%"));
});

test("cyclical and financial lists hold known tickers and do not overlap", () => {
  for (const t of CYCLICAL_TICKERS) assert.ok(knownTickers.has(t) && !isFinancial(t), t);
  assert.ok(has(cautionsFor(base, "BPCL"), "look at several years"));
  assert.equal(debtFor("HDFCBANK", { ...base, debtToEquity: 1 }), "not used");
});

test("business: every company has an explanation, customers and costs, with no judging words", () => {
  assert.deepEqual([...new Set(BRANDS.map((b) => b.ticker))].filter((t) => !BUSINESS[t]), []);
  for (const [t, b] of Object.entries(BUSINESS)) {
    assert.ok(knownTickers.has(t), t);
    assert.ok(b.customers.trim().length > 10, `${t}: missing customers`);
    assert.doesNotMatch(`${b.earns} ${b.customers} ${b.costs}`, /\b(undervalued|overvalued|cheap|expensive|best|leading|strong)\b|%/i, t);
  }
});

test("segments: official source, positive sales, and ITC's shares match its filing", () => {
  for (const [t, s] of Object.entries(SEGMENTS)) {
    assert.ok(BRANDS.some((b) => b.ticker === t) && s.parts.some((p) => p.yours) && s.parts.every((p) => p.sales > 0), t);
    assert.match(new URL(s.url).hostname, /(^|\.)(nseindia\.com|titancompany\.in|swiggy\.com|godrejcp\.com|varunbeverages\.com)$/);
  }
  const total = (t: string) => Math.round(SEGMENTS[t].parts.reduce((x, p) => x + p.sales, 0));
  // Totals printed in the filings
  assert.deepEqual([total("ITC"), total("HINDUNILVR"), total("ETERNAL"), total("SWIGGY"), total("NYKAA"), total("VBL")], [99515, 64468, 54364, 23053, 10022, 22226]);
  assert.equal(total("GODREJCP") - 250, 15178); // less sales between its own parts
  const profit = (t: string) => Math.round(SEGMENTS[t].parts.reduce((x, p) => x + (p.profit ?? 0), 0));
  assert.deepEqual([profit("ITC"), profit("ETERNAL"), profit("SWIGGY"), profit("NYKAA"), profit("TATACONSUM")], [27066, 2027, -2265, 393, 2532]);
  const cig = segmentShares(SEGMENTS.ITC)[0];
  assert.deepEqual([Math.round(cig.salesShare), Math.round(cig.profitShare!)], [41, 82]);
  assert.ok(segmentShares(SEGMENTS.SWIGGY).every((p) => p.profitShare === null)); // a part makes a loss
});

const OWN_SITES = /(^|\.)(itcportal\.com|(hdfc|icici|sbi|kotak)\.bank\.in|bajajfinserv\.in|sbicard\.com|licindia\.in|hdfclife\.com|paytm\.com|sunpharma\.com|tataconsumer\.com|varunbeverages\.com|dil-rjcorp\.com|wipro\.com|suntv\.in|hyundai\.com|bharatpetroleum\.in|olaelectric\.com)$/;

test("lenders and insurers: from the company's own site, dated, and possible values", () => {
  for (const [t, h] of Object.entries(HEALTH)) {
    assert.ok(isFinancial(t) && BRANDS.some((b) => b.ticker === t), t);
    assert.match(new URL(h.url).hostname, OWN_SITES, t);
    assert.match(h.period, /^\d{1,2} \w{3} 20\d\d$/, t);
    if (h.kind === "lender") assert.ok(h.badLoansNet > 0 && h.badLoansNet < h.badLoans && h.badLoans < 15 && (h.margin == null || h.marginPeriod), t);
    else assert.ok(h.solvency >= 1 && h.solvency < 5 && h.kept61 < h.kept13 && h.kept13 <= 100, t);
  }
});

test("owners: from the company's own site, and the groups never pass 100%", () => {
  for (const [t, o] of Object.entries(OWNERS)) {
    assert.ok(BRANDS.some((b) => b.ticker === t), t);
    assert.match(new URL(o.url).hostname, OWN_SITES, t);
    assert.ok(o.promoters + o.indian + o.foreign <= 100 && everyoneElse(o) > 0 && o.promoters <= 100, t);
    assert.ok(o.promoters > 0 || !o.pledge, `${t}: no promoter, so nothing to pledge`);
  }
  assert.equal(everyoneElse(OWNERS.ITC).toFixed(1), "17.0");
});

test("new listings: warned about for two years, then not", () => {
  assert.match(newListingNote("PRISMOYO", new Date("2026-12-29"))[0], /18 Dec 2026/);
  assert.deepEqual(newListingNote("PRISMOYO", new Date("2028-12-19")), []);
  assert.deepEqual(newListingNote("ITC"), []);
});

test("growthOf: average yearly growth, sign changes, and no growth across a gap", () => {
  assert.deepEqual(growthOf({ "2023": 100, "2024": 90, "2025": 120, "2026": 133.1 }), { years: 3, text: "grew about 10% a year" });
  assert.equal(growthOf({ "2023": 100, "2024": 90, "2025": 120, "2026": 900 })?.text, "rose from ₹100 crore to ₹900 crore");
  assert.equal(growthOf({ "2024": -5, "2025": 1, "2026": 9 })?.text, "went from a loss to a profit");
  assert.equal(growthOf({ "2021": 50, "2022": 60, "2025": 90, "2026": 99 }), null);
});

test("cashCheck: compares the same years, and skips companies that hold other people's money", () => {
  const d = { ...base, netIncomeCrore: { "2024": 100, "2025": 100, "2026": 100 }, operatingCashCrore: { "2025": 50, "2026": 60 } };
  assert.match(cashCheck("ITC", d)!, /2 years \(2025 to 2026\).*about ₹55 came in/);
  assert.match(cashCheck("DEVYANI", { ...d, operatingCashCrore: { "2025": 900, "2026": 900 } })!, /made ₹200 crore of profit, and ₹1.8k crore came in/);
  assert.equal(cashCheck("NESTLEIND", { ...d, netIncomeCrore: { "2022": 9, "2025": 9 }, operatingCashCrore: { "2022": 9, "2025": 9 } }), null); // a gap
  assert.equal(cashCheck("HDFCBANK", d), null);
  assert.equal(cashCheck("PAYTM", d), null);
  assert.match(cashCheck("SWIGGY", { ...d, netIncomeCrore: { "2025": -10, "2026": -20 }, operatingCashCrore: { "2025": -5, "2026": -5 } })!, /lost ₹30 crore.*used up ₹10 crore/);
});

test("splitText: whole and fractional ratios", () => {
  assert.deepEqual([2, 1.5, 2.5, 1.2, 1.0371].map(splitText), ["each share became 2", "every 2 shares became 3", "every 2 shares became 5", "every 5 shares became 6", null]);
});

test("one-off notes show only while their year is the newest", () => {
  assert.equal(oneOffFor("IDEA", { netIncomeCrore: { "2025": -1, "2026": 1 } }).length, 1);
  assert.equal(oneOffFor("IDEA", { netIncomeCrore: { "2026": 1, "2027": -1 } }).length, 0);
});

test("stand-in lessons do not count towards the five terms", () => {
  assert.equal(STAND_IN_LESSONS.filter((s) => LESSONS.some((l) => l.id === s.id)).length, 0);
});

// Weekly points, oldest first, ending on 29 Dec 2026.
function weekly(weeks: number) {
  const end = Date.UTC(2026, 11, 29);
  return Array.from({ length: weeks }, (_, i) => ({
    date: new Date(end - (weeks - 1 - i) * 7 * 86400000).toISOString().slice(0, 10),
    close: 100 + i,
  }));
}

test("slicePriceRange: a full year of weekly prices", () => {
  const year = weekly(53);
  const m1 = slicePriceRange(year, "1m");
  assert.ok(m1.points.length >= 5 && m1.points.length <= 6, `1M had ${m1.points.length}`);
  assert.equal(m1.partial, false);
  const m6 = slicePriceRange(year, "6m");
  assert.ok(m6.points.length >= 26 && m6.points.length <= 28, `6M had ${m6.points.length}`);
  assert.equal(m6.partial, false);
  const m12 = slicePriceRange(year, "12m");
  assert.equal(m12.points.length, 53);
  assert.equal(m12.partial, false);
  assert.equal(m12.points[m12.points.length - 1].date, "2026-12-29");
  assert.ok(Math.abs((rangePctChange(m12) ?? 0) - 52) < 1e-9);
});

test("slicePriceRange: a short history is partial on 12M, and its change is not shown", () => {
  const short = weekly(24); // about 161 days
  const m12 = slicePriceRange(short, "12m");
  assert.equal(m12.partial, true);
  assert.equal(m12.points.length, 24);
  assert.equal(rangePctChange(m12), null);
  const m6 = slicePriceRange(short, "6m");
  assert.equal(m6.partial, false); // 161 days is within 35 days of 185
  assert.notEqual(rangePctChange(m6), null);
  assert.equal(slicePriceRange(weekly(18), "6m").partial, true); // about 119 days
});

test("slicePriceRange: empty and single-point input never crash", () => {
  assert.deepEqual(slicePriceRange([], "6m"), { points: [], partial: true });
  assert.deepEqual(slicePriceRange(undefined, "1m"), { points: [], partial: false });
  const one = slicePriceRange(weekly(1), "12m");
  assert.equal(one.points.length, 1);
  assert.equal(one.partial, true);
  assert.equal(rangePctChange(one), null);
  assert.equal(rangePctChange({ points: [{ close: 0 }, { close: 5 }], partial: false }), null);
});

test("checklist: four unique, neutral prompts, and unknown saved ids are dropped", () => {
  assert.equal(CHECKLIST_QUESTIONS.length, 4);
  assert.deepEqual(CHECKLIST_QUESTIONS.map((q) => q.id), ["profit", "debt", "valuation", "risks"]);
  for (const q of CHECKLIST_QUESTIONS) {
    assert.ok(q.label.trim() && q.hint.trim(), `${q.id} is empty`);
    assert.doesNotMatch(`${q.label} ${q.hint}`, /\b(buy|sell|hold|avoid|strong|weak|safe|risky|good|bad|score)\b/i, `${q.id} judges`);
  }
  assert.deepEqual(knownChecks(["debt", "old-id", "debt", "risks"]), ["debt", "risks"]);
  assert.deepEqual(knownChecks(undefined), []);
});

test("brandsInCategory: every brand lands in exactly its own category", () => {
  const total = CATEGORIES.reduce((n, c) => n + brandsInCategory(c.id).length, 0);
  assert.equal(total, BRANDS.length);
  for (const c of CATEGORIES) assert.ok(brandsInCategory(c.id).every((b) => b.category === c.id));
});

test("buildCompareRows: fixed rows, missing stays missing, losses keep their sign", () => {
  const full: StockFundamentals = {
    ticker: "A",
    price: 1234.5,
    peRatio: 22.24,
    debtToEquity: 0.4,
    returnOnEquity: 0.18,
    profitMargin: 0.1,
    marketCapCrore: 250000,
    priceHistory: weekly(53),
  };
  const odd: StockFundamentals = { ticker: "B", debtToEquity: -3, marketCapCrore: -4154, priceHistory: weekly(24) };
  const rows = buildCompareRows([{ ticker: "A", data: full }, { ticker: "B", data: odd }, { ticker: "C" }]);
  assert.deepEqual(rows.map((r) => r.label), ["Share price", "Last 12 months", "P/E", "Debt-to-equity", "ROE", "Profit margin", "Company size"]);
  const get = (label: string) => rows.find((r) => r.label === label)!.values;
  assert.ok(rows.every((r) => r.values.length === 3));

  assert.equal(get("Share price")[0], "₹1,234.5");
  assert.equal(get("Last 12 months")[0], "+52.0%");
  assert.equal(get("P/E")[0], "22.2");
  assert.equal(get("ROE")[0], "18.0%");
  assert.equal(get("Company size")[0], "₹2.50 lakh crore");

  assert.equal(get("Last 12 months")[1], "n/a"); // 24 weeks is not a year
  assert.equal(get("Debt-to-equity")[1], "not meaningful");
  assert.equal(get("Company size")[1], "−₹4.2k crore");

  // No data at all: every cell says so, none is a zero.
  for (const r of rows) assert.match(r.values[2], /^(n\/a|not available)$/, `${r.label} for C`);
  assert.ok(rows.every((r) => r.values.every((v) => !/^₹?0(\.0+)?%?$/.test(v))));
});

// A small stand-in for the browser's storage.
function fakeStorage(start: Record<string, unknown>) {
  const map = new Map(Object.entries(start).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
  const store = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
  // Object.keys(localStorage) lists the saved keys in a browser, so do the same here.
  (globalThis as Record<string, unknown>).localStorage = new Proxy(store, {
    ownKeys: () => [...map.keys()],
    getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
  });
  return map;
}

test("old accounts: picks, tags and notes carry over, and the stored passwords go", () => {
  const profile = { selections: ["m-toothpaste"], assumedDefaults: false, completedAt: "2026-12-01", tags: { TCS: "Hold" }, notes: { TCS: "mine" } };
  const map = fakeStorage({
    "usefolio.accounts": { "a@x.in": { name: "Asha", passwordHash: "abc" }, "b@x.in": { name: "Bala", passwordHash: "def" } },
    "usefolio.session": "a@x.in",
    "usefolio.profile.a@x.in": profile,
    "usefolio.profile.b@x.in": { ...profile, completedAt: "2026-12-20" },
  });
  moveOldAccount();
  assert.equal(loadName(), "Asha");
  assert.deepEqual(loadProfile(), { ...profile, tags: { TCS: "I own this" } });
  assert.ok(![...map.values()].some((v) => v.includes("passwordHash")));
  assert.ok(map.has("usefolio.profile.b@x.in"), "someone else's picks must not be deleted");
  moveOldAccount(); // doing it again changes nothing
  assert.equal(loadName(), "Asha");
  clearDevice();
  assert.equal(map.size, 0);
});

test("old accounts: logged out means the latest list, and a newer list is never replaced", () => {
  const profile = { selections: ["old"], assumedDefaults: false, completedAt: "2026-12-01" };
  const old = {
    "usefolio.accounts": { "a@x.in": { name: "Asha" }, "b@x.in": { name: "Bala" } },
    "usefolio.profile.a@x.in": profile,
    "usefolio.profile.b@x.in": { ...profile, completedAt: "2026-12-20" },
  };
  fakeStorage(old);
  moveOldAccount();
  assert.equal(loadName(), "Bala");
  fakeStorage(old);
  saveProfile({ ...profile, selections: ["new"] });
  moveOldAccount();
  assert.deepEqual(loadProfile()?.selections, ["new"]);
});

test("signing in joins picks and never swaps real ones for the assumed day", () => {
  const own = (...selections: string[]) => ({ selections, assumedDefaults: false });
  const assumed = { selections: ["x"], assumedDefaults: true };
  assert.deepEqual(joinPicks(own("a", "b"), own("b", "c")), own("b", "c", "a"));
  assert.deepEqual(joinPicks(assumed, own("a")), own("a"));
  assert.deepEqual(joinPicks(own("a"), assumed), own("a"));
  assert.deepEqual(joinPicks(assumed, null), assumed);
  assert.deepEqual(joinPicks(own("a"), own()), own("a"));
  assert.equal(joinPicks(null, null), null);
});

test("email accounts stay off when no server is set up", () => {
  assert.equal(accountsOpen, false);
});


test("maxDrawdown: finds the largest peak-to-trough fall and ignores too-short input", () => {
  assert.equal(maxDrawdown([]), null);
  assert.equal(maxDrawdown([{ date: "2026-01-01", close: 100 }]), null);
  const dd = maxDrawdown([
    { date: "2026-01-01", close: 100 },
    { date: "2026-02-01", close: 150 },
    { date: "2026-03-01", close: 90 },
    { date: "2026-04-01", close: 130 },
  ]);
  assert.ok(dd);
  assert.equal(dd.peakDate, "2026-02-01");
  assert.equal(dd.troughDate, "2026-03-01");
  assert.equal(Math.round(dd.dropPct), -40);
  const rising = maxDrawdown([
    { date: "2026-01-01", close: 100 },
    { date: "2026-02-01", close: 120 },
  ]);
  assert.equal(rising?.dropPct, 0);
});

test("sizeBand: rough crore thresholds and missing values", () => {
  assert.equal(sizeBand(null), null);
  assert.equal(sizeBand(0), null);
  assert.equal(sizeBand(150000)?.label, "Large company");
  assert.equal(sizeBand(50000)?.label, "Mid-sized company");
  assert.equal(sizeBand(30000)?.label, "Smaller company"); // below AMFI's June 2026 line
  assert.equal(sizeBand(8000)?.label, "Smaller company");
});

test("impliedGrowth: simple arithmetic for higher P/Es only", () => {
  assert.equal(impliedGrowth(null), null);
  assert.equal(impliedGrowth(20), null);
  const g = impliedGrowth(80, 20, 5);
  assert.ok(g);
  assert.equal(g.multiple, 4);
  assert.ok(g.annualPct > 31 && g.annualPct < 33);
});

test("benchmarkCompare: compares matching windows and hides partial histories", () => {
  const full = weekly(53);
  const bench = full.map((p, i) => ({ date: p.date, close: 200 + i }));
  const cmp = benchmarkCompare(full, bench, "12m");
  assert.ok(cmp);
  assert.equal(Math.round(cmp.stockPct), 52);
  assert.equal(Math.round(cmp.benchmarkPct), 26);
  assert.equal(Math.round(cmp.diffPct), 26);
  assert.equal(benchmarkCompare(weekly(20), bench, "12m"), null);
  assert.equal(benchmarkCompare(full, [], "12m"), null);
});

test("slicePriceRange: supports 5y toggle when history is available", () => {
  const fiveY = weekly(261);
  const s = slicePriceRange(fiveY, "5y");
  assert.equal(s.partial, false);
  assert.ok(s.points.length >= 260);
  assert.equal(slicePriceRange(weekly(53), "5y").partial, true);
});

test("search: names that start with the text come before names that only contain it", () => {
  const found = searchBrands("ti");
  const firstOther = found.findIndex((b) => !/(^|\s)ti/i.test(`${b.brand} ${b.company} ${b.ticker}`));
  assert.ok(found.findIndex((b) => b.ticker === "TITAN") < firstOther);
  assert.equal(searchBrands("").length, BRANDS.length);
  assert.equal(searchBrands("zzzz").length, 0);
});

test("added companies: join the list, come out again, and survive signing in", () => {
  const titan = BRANDS.find((b) => b.ticker === "TITAN" && b.id === "titan") ?? BRANDS.find((b) => b.ticker === "TITAN")!;
  const picks = toggleAdded(["m-toothpaste"], titan);
  const item = buildWatchlist(picks).find((w) => w.ticker === "TITAN");
  assert.deepEqual(item?.reasons, []); // never claims the person uses it
  assert.deepEqual(toggleAdded(picks, titan), ["m-toothpaste"]);
  // A company already in the routine keeps its reason and is not listed twice.
  const colgate = BRANDS.find((b) => b.ticker === "COLPAL")!;
  const both = buildWatchlist(["m-toothpaste", addedPick(colgate)]).filter((w) => w.ticker === "COLPAL");
  assert.equal(both.length, 1);
  assert.deepEqual(both[0].reasons, ["Toothpaste"]);
  // Added on a typical day here, then signing in to an account with its own picks.
  const joined = joinPicks({ selections: ["x", addedPick(titan)], assumedDefaults: true }, { selections: ["m-toothpaste"], assumedDefaults: false });
  assert.deepEqual(joined, { selections: ["m-toothpaste", addedPick(titan)], assumedDefaults: false });
});

test("industryBreakdown: neutral counts, percentages sum to 100%, and empty list is safe", () => {
  const empty = industryBreakdown([]);
  assert.equal(empty.totalCompanies, 0);
  assert.equal(empty.top, null);
  assert.equal(empty.missing.length, CATEGORIES.length);

  const list = buildWatchlist(["m-toothpaste", "m-soap-shampoo", "d-bank"]);
  const s = industryBreakdown(list);
  assert.equal(s.totalCompanies, list.length);
  const sumPct = s.present.reduce((a, b) => a + b.pct, 0);
  assert.ok(Math.abs(sumPct - 100) < 0.01, `expected ~100%, got ${sumPct}`);
  assert.equal(s.present.length + s.missing.length, CATEGORIES.length);
  assert.equal(s.top?.count, s.present[0].count);
});

test("lookBackNotes: sorts due milestones oldest first, ignores blanks, handles missing dates", () => {
  const now = new Date("2026-12-30T00:00:00Z");
  const out = lookBackNotes(
    {
      ITC: "Watching cigarette tax risk.",
      HDFCBANK: "Check loan growth.",
      TITAN: "Gold price impact on margins.",
      DMART: "Store rollout pace.",
      SWIGGY: "Old note with no date.",
      EMPTY: "   ",
    },
    {
      ITC: "2025-11-01", // 12m+
      HDFCBANK: "2026-06-01", // 6m+
      TITAN: "2026-09-15", // 3m+
      DMART: "2026-12-20", // recent
    },
    now,
  );
  assert.deepEqual(out.map((n) => [n.ticker, n.stage]), [
    ["ITC", "12m"],
    ["HDFCBANK", "6m"],
    ["TITAN", "3m"],
    ["DMART", "recent"],
    ["SWIGGY", "undated"],
  ]);
  assert.deepEqual(lookBackNotes(undefined, undefined, now), []);
});

test("wholePicture data: costs are dated and SEBI links use official domains", () => {
  assert.match(COSTS_CHECKED_ON, /\d{1,2} \w{3} 20\d\d/);
  assert.ok(DELIVERY_COSTS.length >= 6);
  assert.equal(new URL(SEBI_FO_STUDY.url).hostname, "www.sebi.gov.in");
  for (const link of SEBI_LINKS) {
    assert.match(new URL(link.url).hostname, /(^|\.)sebi\.gov\.in$/);
  }
});
