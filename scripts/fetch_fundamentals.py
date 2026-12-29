"""
Fetch beginner-friendly fundamentals for every ticker in src/data/brands.ts
and src/data/competitors.ts, and write them to public/data/fundamentals.json for the static site.

Usage (from the project root):
    python3 -m venv .venv && . .venv/bin/activate
    pip install -r scripts/requirements.txt
    python scripts/fetch_fundamentals.py

Source: Yahoo Finance via the unofficial `yfinance` library. Free, but not
licensed for redistribution and it can break or rate-limit. Every value is
stored with its source and fetch time, and missing data is recorded as
missing rather than guessed.

If a ticker fails or comes back incomplete, its previous numbers are kept with
their original `asOf` date. If too many fail, nothing is written and the script
exits with an error, so a bad run never replaces good data.

Units: money is written in crore (1 crore = 10,000,000 rupees).
"""

from __future__ import annotations

import json
import re
import sys
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TICKER_FILES = [ROOT / "src" / "data" / "brands.ts", ROOT / "src" / "data" / "competitors.ts"]
OUT_FILE = ROOT / "public" / "data" / "fundamentals.json"
HISTORY_5Y_FILE = ROOT / "public" / "data" / "history5y.json"
CRORE = 1e7
PAUSE_SECONDS = 1.5  # be gentle with the free endpoint
RETRIES = 3

# A company that split in two. The old price was for both halves, so prices from before that week cannot be compared.
# Add the week here when a refresh prints "Big weekly fall" and the reason is a demerger, not bad news.
DEMERGED_WEEK = {
    "TMPV": "2025-10-13",  # Tata Motors moved its trucks and buses into a separate company
    "ABFRL": "2025-05-19",  # Aditya Birla Fashion moved Madura (Louis Philippe, Van Heusen) into a separate company
}
MIN_FRESH_SHARE = 0.9  # below this, the run fails and the old file stays
GIVE_UP_AFTER = 5  # failures in a row from the start: Yahoo is blocking us, stop early
REQUIRED = ["price", "revenueCrore", "priceHistory"]
YEARLY = ["revenueCrore", "netIncomeCrore", "operatingCashCrore"]
KEEP_YEARS = 6  # six year-ends make five years of growth. Yahoo only gives about four, so older ones are kept from our last file


def read_tickers() -> list[str]:
    text = "\n".join(f.read_text(encoding="utf-8") for f in TICKER_FILES)
    found = re.findall(r'ticker:\s*"([A-Z0-9&\-]+)"', text)
    # Keep order, drop duplicates.
    return list(dict.fromkeys(found))


def first_row(frame, names: list[str]):
    """Return the first matching row from a yfinance statement, or None."""
    if frame is None or frame.empty:
        return None
    for name in names:
        if name in frame.index:
            return frame.loc[name]
    return None


def to_crore(value) -> float | None:
    try:
        if value is None or value != value:  # NaN check
            return None
        return round(float(value) / CRORE, 2)
    except (TypeError, ValueError):
        return None


_fx_cache: dict[str, float] = {}


def fx_to_inr(currency: str | None) -> float:
    """Approximate rate from `currency` to INR, using today's rate. 1.0 if already INR."""
    if not currency or currency == "INR":
        return 1.0
    if currency not in _fx_cache:
        import yfinance as yf  # imported here so the offline tests run without it

        rate = yf.Ticker(f"{currency}INR=X").info.get("regularMarketPrice")
        if rate is None:
            hist = yf.Ticker(f"{currency}INR=X").history(period="5d")
            rate = float(hist["Close"].iloc[-1]) if not hist.empty else None
        if rate is None:
            raise ValueError(f"no exchange rate for {currency}")
        _fx_cache[currency] = float(rate)
    return _fx_cache[currency]


def yearly_series(row, fx: float = 1.0) -> dict[str, float]:
    """{'2024': 123.4, ...} in crore, newest first."""
    if row is None:
        return {}
    out: dict[str, float] = {}
    for col, value in row.items():
        crore = to_crore(value * fx if value is not None and value == value else None)
        if crore is not None:
            out[str(col.year)] = crore
    return out


def latest(frame, names: list[str]) -> float | None:
    """Newest value of a statement row, or None."""
    row = first_row(frame, names)
    if row is None or len(row) == 0 or row.iloc[0] is None or row.iloc[0] != row.iloc[0]:
        return None
    return float(row.iloc[0])


def close_to(a: float | None, b: float | None, tolerance: float = 0.25) -> bool:
    return bool(a and b and abs(a / b - 1) <= tolerance)


def checked_size(price, yahoo_pe, yahoo_cap, profit_12m, shares_now, shares_filed) -> tuple[float | None, float | None]:
    """(P/E, market value in rupees), after checking Yahoo's figures against each other.

    Yahoo sometimes gives a P/E that does not match its own profit figure (Varun Beverages:
    144 instead of 40), or a share count from before a bonus issue, which halves the company's
    size (LIC). So work both out from price, profit and the two share counts it gives.
    All amounts are in plain rupees."""
    cap_now = price * shares_now if price and shares_now else None
    cap_filed = price * shares_filed if price and shares_filed else None
    cap = yahoo_cap or cap_now or cap_filed
    if not profit_12m or profit_12m <= 0:
        return None, cap  # no profit, no P/E
    pe_now = cap_now / profit_12m if cap_now else None
    pe_filed = cap_filed / profit_12m if cap_filed else None
    if yahoo_pe is None:
        return (pe_now if close_to(pe_now, pe_filed, 0.1) else None), cap
    if close_to(yahoo_pe, pe_now):
        return yahoo_pe, cap
    if close_to(yahoo_pe, pe_filed):
        return yahoo_pe, cap_filed  # the current share count is the odd one out
    if close_to(pe_now, pe_filed, 0.1):
        return pe_now, cap  # both share counts agree, so Yahoo's P/E is the odd one out
    return None, cap  # nothing agrees: show "n/a", never a guess


def payouts(actions, today: date) -> tuple[float, dict | None]:
    """(dividends per share over the last 12 months, newest bonus issue or split in the last 3 years).

    Yahoo leaves a column out when a company never paid a dividend or never split its shares."""
    def past(name: str, days: int) -> list[tuple[date, float]]:
        if actions is None or len(actions) == 0 or name not in actions:
            return []
        rows = [(when.date(), float(v)) for when, v in actions[name].items() if v and v == v]
        return [(d, v) for d, v in rows if today - timedelta(days=days) < d <= today]

    splits = past("Stock Splits", 3 * 365)
    last = {"date": splits[-1][0].isoformat(), "ratio": round(splits[-1][1], 4)} if splits else None
    return round(sum(v for _, v in past("Dividends", 365)), 2), last


def next_results(calendar, today: date) -> dict | None:
    """The next results date, and whether Yahoo is only estimating it."""
    dates = sorted(d for d in (calendar or {}).get("Earnings Date") or [] if d >= today)
    # Anything other than a clear "not an estimate" is treated as an estimate.
    return {"date": dates[0].isoformat(), "estimate": calendar.get("Is Earnings Date Estimate") is not False} if dates else None


def optional(read, fallback=None):
    """An extra Yahoo does not have must not cost us a company's main numbers.

    A lost connection or a rate limit is different: raise it, so the company is tried again instead of saved half empty."""
    try:
        return read()
    except Exception as exc:  # noqa: BLE001
        if any(sign in str(exc) for sign in ("429", "Too Many Requests", "curl:", "Connection", "timed out")):
            raise
        return fallback


def price_history(t, period: str = "1y") -> list[dict]:
    """Weekly closing prices in rupees: [{'date': '2026-01-05', 'close': 1234.5}, ...].

    Returns [] if Yahoo has no history. This never fails the whole ticker."""
    try:
        # auto_adjust would lower past prices by later dividends, so they would not be the prices people paid.
        # With it off, prices are still corrected for bonus issues and splits.
        hist = t.history(period=period, interval="1wk", auto_adjust=False)
        if hist is None or hist.empty:
            return []
        out = []
        for idx, close in hist["Close"].items():
            if close is None or close != close:  # NaN check
                continue
            out.append({"date": idx.strftime("%Y-%m-%d"), "close": round(float(close), 2)})
        splits = [(i.strftime("%Y-%m-%d"), float(v)) for i, v in hist["Stock Splits"].items() if v and v == v] if "Stock Splits" in hist else []
        return fix_missed_splits(out, splits)
    except Exception:  # noqa: BLE001
        return []


def fix_missed_splits(series: list[dict], splits: list[tuple[str, float]]) -> list[dict]:
    """Yahoo sometimes corrects only the newest prices for a bonus issue or split, which leaves a cliff in the chart.

    If a week before the split falls by almost exactly the split ratio, correct the older prices too.
    Trent, Dec 2026: the 1.5 split of June 2026 was applied from 1 January 2026 only."""
    out = [dict(p) for p in series]
    for when, ratio in splits:
        if ratio < 1.4:
            continue  # too close to an ordinary bad week to tell apart
        for i in range(1, len(out)):
            if out[i]["date"] > when:
                break
            if abs(out[i]["close"] / out[i - 1]["close"] * ratio - 1) < 0.06:
                for p in out[:i]:
                    p["close"] = round(p["close"] / ratio, 2)
                break
    return out


def comparable(symbol: str, series: list[dict]) -> list[dict]:
    """Drop prices from before a demerger, and point out other big falls for a person to look at."""
    start = DEMERGED_WEEK.get(symbol, "")
    out = [p for p in series if p["date"] >= start]
    for a, b in zip(out, out[1:]):
        if b["close"] < a["close"] * 0.65:
            print(f"  Big weekly fall in {symbol}, {b['date']}: {a['close']} to {b['close']}. A demerger? See DEMERGED_WEEK.")
    return out


def last_year(series: list[dict]) -> list[dict]:
    """Slice a weekly price series down to the last 365 days relative to its newest point."""
    if not series:
        return []
    latest = date.fromisoformat(series[-1]["date"])
    cutoff = (latest - timedelta(days=365)).isoformat()
    return [p for p in series if p["date"] >= cutoff]


def fetch_nifty_history() -> list[dict]:
    """Weekly Nifty 50 (^NSEI) closes for up to 5 years, used for neutral benchmark context."""
    import yfinance as yf  # imported here so the offline tests run without it

    return price_history(yf.Ticker("^NSEI"), period="5y")


def fetch_one(symbol: str) -> dict:
    import yfinance as yf  # imported here so the offline tests run without it

    ns = f"{symbol}.NS"
    last_error = "no data returned"
    for attempt in range(RETRIES):
        try:
            t = yf.Ticker(ns)
            info = t.info or {}
            if not info.get("shortName") and not info.get("longName"):
                raise ValueError("no company info returned (check the ticker)")

            # Statements are in the company's reporting currency (e.g. Infosys reports USD).
            reported = info.get("financialCurrency") or "INR"
            fx = fx_to_inr(reported)

            bs = t.balance_sheet
            debt_row = first_row(bs, ["Total Debt"])
            equity_row = first_row(bs, ["Stockholders Equity", "Common Stock Equity"])
            debt = to_crore(debt_row.iloc[0] * fx) if debt_row is not None else None
            equity = to_crore(equity_row.iloc[0] * fx) if equity_row is not None else None
            if debt is not None and equity:
                debt_to_equity = round(debt / equity, 2)
                de_source = "balance sheet: total debt / shareholders' equity"
            else:
                raw = info.get("debtToEquity")
                debt_to_equity = round(raw / 100, 2) if raw is not None else None
                de_source = "Yahoo summary (percent converted to ratio)" if raw is not None else None

            income = t.income_stmt
            net_income = yearly_series(first_row(income, ["Net Income", "Net Income Common Stockholders"]), fx)
            revenue = yearly_series(first_row(income, ["Total Revenue", "Operating Revenue"]), fx)

            profit_12m = info.get("netIncomeToCommon")
            profit_12m = profit_12m * fx if profit_12m is not None else None
            revenue_12m = info.get("totalRevenue")
            revenue_12m = revenue_12m * fx if revenue_12m else None
            price = info.get("currentPrice") or info.get("regularMarketPrice")
            pe, cap = checked_size(
                price, info.get("trailingPE"), info.get("marketCap"), profit_12m,
                info.get("sharesOutstanding"), latest(bs, ["Ordinary Shares Number", "Share Issued"]),
            )
            total_debt = latest(bs, ["Total Debt"])
            leases = latest(bs, ["Capital Lease Obligations"])
            book = info.get("priceToBook")

            today = datetime.now(timezone(timedelta(hours=5, minutes=30))).date()  # India
            cash = optional(lambda: yearly_series(first_row(t.cashflow, ["Operating Cash Flow"]), fx), {})
            dividend, split = optional(lambda: payouts(t.actions, today), (None, None))

            history_5y = comparable(symbol, price_history(t, period="5y"))
            return {
                "ticker": symbol,
                "name": info.get("shortName") or info.get("longName"),
                "price": price,
                "reportedCurrency": reported,
                "fxRateToInr": round(fx, 4) if reported != "INR" else None,
                "marketCapCrore": to_crore(cap),
                "peRatio": round(pe, 1) if pe else None,
                "profitLast12mCrore": to_crore(profit_12m),
                "priceToSales": round(cap / revenue_12m, 1) if cap and revenue_12m else None,
                "priceToBook": round(book, 1) if book and book > 0 else None,
                "leaseShareOfDebt": round(leases / total_debt, 2) if leases is not None and total_debt else None,
                "fiscalYearEnd": income.columns[0].strftime("%Y-%m-%d") if income is not None and not income.empty else None,
                "debtToEquity": debt_to_equity,
                "debtToEquitySource": de_source,
                "returnOnEquity": round(info["returnOnEquity"], 3) if info.get("returnOnEquity") is not None else None,
                "profitMargin": round(info["profitMargins"], 3) if info.get("profitMargins") is not None else None,
                "netIncomeCrore": net_income,
                "revenueCrore": revenue,
                "operatingCashCrore": cash,
                "dividendLast12m": dividend,
                "lastSplit": split,
                "nextResults": optional(lambda: next_results(t.calendar, today)),
                "website": info.get("website"),
                "priceHistory": last_year(history_5y),
                "priceHistory5y": history_5y,
                "error": None,
            }
        except Exception as exc:  # noqa: BLE001 - we want to keep going on any failure
            last_error = str(exc)
            if "429" in last_error or "Too Many Requests" in last_error:
                time.sleep(20 * (attempt + 1))
            else:
                time.sleep(3)
    return {"ticker": symbol, "error": last_error}


def is_complete(record: dict, old: dict | None = None) -> bool:
    """False if the fetch failed or Yahoo silently left out a field every company should have.

    Yahoo has no yearly profit for some newly listed companies (OYO, Atomberg). That is only a failure if we had it before."""
    if record.get("error") or not all(record.get(field) for field in REQUIRED):
        return False
    return bool(record.get("netIncomeCrore")) or not (old or {}).get("netIncomeCrore")


def keep_older_years(record: dict, old: dict | None) -> dict:
    """Add the years Yahoo has dropped, from our last file, so the growth figures can cover more years over time.

    Years Yahoo still gives always win. Rupee amounts of companies that report in dollars are moved to today's rate."""
    if not old or old.get("reportedCurrency") != record.get("reportedCurrency"):
        return record
    rate = (record.get("fxRateToInr") or 1) / (old.get("fxRateToInr") or 1)
    out = dict(record)
    for field in YEARLY:
        new = record.get(field) or {}
        if not new:
            continue
        oldest, newest = min(map(int, new)), max(map(int, new))
        kept = {y: round(v * rate, 2) for y, v in (old.get(field) or {}).items() if newest - KEEP_YEARS < int(y) < oldest}
        out[field] = {**new, **dict(sorted(kept.items(), reverse=True))}
    return out


def merge(fetched: dict[str, dict], previous: dict, now: str) -> tuple[dict[str, dict], list[str]]:
    """Combine a new run with the last file. Returns (stocks, tickers that are not fresh)."""
    old_stocks = previous.get("stocks", {})
    stocks: dict[str, dict] = {}
    not_fresh: list[str] = []
    for symbol, record in fetched.items():
        old = old_stocks.get(symbol)
        if is_complete(record, old):
            stocks[symbol] = {**keep_older_years(record, old), "asOf": now}
            continue
        not_fresh.append(symbol)
        if old and is_complete(old):
            stocks[symbol] = {**old, "asOf": old.get("asOf") or previous.get("generatedAt")}
        else:
            stocks[symbol] = {**record, "asOf": now}
    return stocks, not_fresh


def enough_fresh(total: int, not_fresh: int) -> bool:
    return total > 0 and (total - not_fresh) / total >= MIN_FRESH_SHARE


def merge_history_5y(fetched: dict[str, dict], previous_5y: dict) -> dict[str, list[dict]]:
    """Keep each ticker's previous 5Y series if a refresh fails or returns empty."""
    old_series = previous_5y.get("series", {})
    out: dict[str, list[dict]] = {}
    for symbol, record in fetched.items():
        fresh = record.get("priceHistory5y") if not record.get("error") else None
        if fresh:
            out[symbol] = fresh
        elif old_series.get(symbol):
            out[symbol] = old_series[symbol]
    return out


def main() -> int:
    tickers = read_tickers()
    print(f"Fetching {len(tickers)} tickers...")
    results = {}
    for symbol in tickers:
        data = fetch_one(symbol)
        results[symbol] = data
        status = "ok" if not data.get("error") else f"FAILED: {data['error']}"
        print(f"  {symbol:<12} {status}")
        if len(results) == GIVE_UP_AFTER and all(r.get("error") for r in results.values()):
            print(f"\nThe first {GIVE_UP_AFTER} tickers all failed, so Yahoo is probably blocking requests. Nothing written.")
            return 1
        time.sleep(PAUSE_SECONDS)

    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    previous = json.loads(OUT_FILE.read_text(encoding="utf-8")) if OUT_FILE.exists() else {}
    previous_5y = json.loads(HISTORY_5Y_FILE.read_text(encoding="utf-8")) if HISTORY_5Y_FILE.exists() else {}
    stocks, not_fresh = merge(results, previous, now)
    if not_fresh:
        print(f"\nNot refreshed ({len(not_fresh)}): {', '.join(not_fresh)}. Older numbers are kept where we have them.")
        print("If the same ticker fails every day, it is probably renamed or wrong. Check it on NSE.")
    if not enough_fresh(len(tickers), len(not_fresh)):
        print(f"Fewer than {MIN_FRESH_SHARE:.0%} of tickers refreshed. Nothing written.")
        return 1

    # Strip inline priceHistory5y so fundamentals.json stays small; lazy-load history5y.json only on 5Y toggle.
    series_5y = merge_history_5y(results, previous_5y)
    clean_stocks = {sym: {k: v for k, v in rec.items() if k != "priceHistory5y"} for sym, rec in stocks.items()}
    try:
        nifty_history = fetch_nifty_history() or previous.get("niftyHistory") or []
    except Exception:  # noqa: BLE001 - benchmark failure must not block company refresh
        nifty_history = previous.get("niftyHistory") or []
    payload = {
        "generatedAt": now,
        "currency": "INR",
        "unitNote": "Money is in crore (1 crore = 10 million rupees). Ratios are plain numbers.",
        "source": "Yahoo Finance via yfinance (unofficial, not for redistribution)",
        "has5y": bool(series_5y),
        "niftyHistory": nifty_history,
        "stocks": clean_stocks,
    }
    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    if series_5y:
        history_payload = {
            "generatedAt": now,
            "source": "Yahoo Finance via yfinance (unofficial, not for redistribution)",
            "demerged": {s: d for s, d in DEMERGED_WEEK.items() if s in series_5y},
            "series": series_5y,
        }
        HISTORY_5Y_FILE.write_text(json.dumps(history_payload, ensure_ascii=False), encoding="utf-8")
    print(f"\nWrote {OUT_FILE.relative_to(ROOT)}: {len(tickers) - len(not_fresh)}/{len(tickers)} tickers refreshed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
