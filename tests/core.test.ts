// Offline unit tests for the data tables and plain-language helpers. Run with `npm test`.
// Vite's SSR build bundles this file (resolving extensionless imports), then Node's built-in runner runs it.
// It sits outside src/, so `npm run build` neither typechecks nor ships it.
import { test } from "node:test";
import assert from "node:assert/strict";

import { BRANDS } from "../src/data/brands";
import { COMPETITOR_LISTINGS } from "../src/data/competitors";
import { ROUTINE_STEPS } from "../src/data/routines";
import { LESSONS, LEVELS } from "../src/data/lessons";
import { competitorsFor } from "../src/lib/peers";
import { buildWatchlist } from "../src/lib/watchlist";
import { cautionsFor, formatCrore, isFinancial, FINANCIAL_TICKERS, type StockFundamentals } from "../src/lib/fundamentals";
import { fmtDay } from "../src/lib/commodities";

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
  assert.ok(has(swing, "Profit changed by +200%"));
  const turnaround = cautionsFor({ ...base, netIncomeCrore: { "2025": -27384, "2026": 34552 } });
  assert.ok(has(turnaround, "moved from a loss to a profit"));
  assert.ok(!has(turnaround, "%"));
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
