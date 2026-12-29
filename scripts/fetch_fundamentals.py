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

Units: money is written in crore (1 crore = 10,000,000 rupees).
"""

from __future__ import annotations

import json
import re
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import yfinance as yf

ROOT = Path(__file__).resolve().parent.parent
TICKER_FILES = [ROOT / "src" / "data" / "brands.ts", ROOT / "src" / "data" / "competitors.ts"]
OUT_FILE = ROOT / "public" / "data" / "fundamentals.json"
CRORE = 1e7
PAUSE_SECONDS = 1.5  # be gentle with the free endpoint
RETRIES = 3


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


def price_history(t) -> list[dict]:
    """Weekly closing prices for the last 12 months, in rupees: [{'date': '2026-01-05', 'close': 1234.5}, ...].

    Returns [] if Yahoo has no history. This never fails the whole ticker."""
    try:
        hist = t.history(period="1y", interval="1wk")
        if hist is None or hist.empty:
            return []
        out = []
        for idx, close in hist["Close"].items():
            if close is None or close != close:  # NaN check
                continue
            out.append({"date": idx.strftime("%Y-%m-%d"), "close": round(float(close), 2)})
        return out
    except Exception:  # noqa: BLE001
        return []


def fetch_one(symbol: str) -> dict:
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

            return {
                "ticker": symbol,
                "name": info.get("shortName") or info.get("longName"),
                "price": info.get("currentPrice") or info.get("regularMarketPrice"),
                "reportedCurrency": reported,
                "fxRateToInr": round(fx, 4) if reported != "INR" else None,
                "marketCapCrore": to_crore(info.get("marketCap")),
                "peRatio": round(info["trailingPE"], 1) if info.get("trailingPE") else None,
                "debtToEquity": debt_to_equity,
                "debtToEquitySource": de_source,
                "returnOnEquity": round(info["returnOnEquity"], 3) if info.get("returnOnEquity") is not None else None,
                "profitMargin": round(info["profitMargins"], 3) if info.get("profitMargins") is not None else None,
                "netIncomeCrore": net_income,
                "revenueCrore": revenue,
                "priceHistory": price_history(t),
                "error": None,
            }
        except Exception as exc:  # noqa: BLE001 - we want to keep going on any failure
            last_error = str(exc)
            if "429" in last_error or "Too Many Requests" in last_error:
                time.sleep(20 * (attempt + 1))
            else:
                break
    return {"ticker": symbol, "error": last_error}


def main() -> int:
    tickers = read_tickers()
    print(f"Fetching {len(tickers)} tickers...")
    results = {}
    for symbol in tickers:
        data = fetch_one(symbol)
        results[symbol] = data
        status = "ok" if not data.get("error") else f"FAILED: {data['error']}"
        print(f"  {symbol:<12} {status}")
        time.sleep(PAUSE_SECONDS)

    ok = sum(1 for v in results.values() if not v.get("error"))
    payload = {
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "currency": "INR",
        "unitNote": "Money is in crore (1 crore = 10 million rupees). Ratios are plain numbers.",
        "source": "Yahoo Finance via yfinance (unofficial, not for redistribution)",
        "stocks": results,
    }
    OUT_FILE.parent.mkdir(parents=True, exist_ok=True)
    OUT_FILE.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nWrote {OUT_FILE.relative_to(ROOT)}: {ok}/{len(tickers)} tickers have data.")
    if ok < len(tickers):
        print("Tickers with errors are likely renamed or wrong. Check them on NSE.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
