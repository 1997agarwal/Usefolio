"""
Check every ticker in src/data/brands.ts and src/data/competitors.ts against
NSE's official list of listed shares.

Usage (from the project root):
    python scripts/check_tickers.py           # check, change nothing
    python scripts/check_tickers.py --record  # after reading the names, save them with today's date
    python scripts/check_tickers.py --new     # every quarter: shares listed in the last 100 days, to read through

A renamed share is easy to miss: Yahoo keeps answering for the old symbol with a
price that has stopped moving. So the refresh runs this check every weekday.

scripts/nse_checked.json holds the NSE name and ISIN seen for each ticker when a
person last checked it. The first seven characters of an ISIN identify the
company, so the check also notices if NSE gives a symbol to someone else.

The daily check cannot see that a product has moved to a different company, as Jio did. So --new
lists the newest shares, and any that look like a rival we call unlisted. A person has to read it.

Exit code: 1 if a ticker needs attention. If NSE cannot be reached the check is
skipped with a warning, because that says nothing about the tickers.
"""

from __future__ import annotations

import csv
import io
import json
import re
import sys
import urllib.request
from datetime import date, datetime, timedelta
from pathlib import Path

from fetch_fundamentals import TICKER_FILES, read_tickers

RECORD_FILE = Path(__file__).resolve().parent / "nse_checked.json"
NSE = "https://nsearchives.nseindia.com/content/equities/"


def download(name: str) -> str:
    request = urllib.request.Request(NSE + name, headers={"User-Agent": "Mozilla/5.0 (compatible; daily-price-reader)"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read().decode("utf-8-sig", "replace")


def parse_listed(text: str) -> dict[str, dict]:
    """{symbol: {"name", "isin"}} from NSE's EQUITY_L.csv."""
    rows = [{k.strip(): (v or "").strip() for k, v in row.items() if k} for row in csv.DictReader(io.StringIO(text))]
    listed = {r["SYMBOL"]: {"name": r["NAME OF COMPANY"], "isin": r["ISIN NUMBER"]} for r in rows}
    if len(listed) < 1000:
        raise ValueError(f"only {len(listed)} shares in NSE's list")
    return listed


def parse_renames(text: str) -> dict[str, tuple[str, str]]:
    """{old symbol: (new symbol, date)} from NSE's symbolchange.csv."""
    rows = [[c.strip() for c in row] for row in csv.reader(io.StringIO(text))]
    return {r[1]: (r[2], r[3]) for r in rows if len(r) >= 4}


def new_listings(text: str, since: date) -> list[tuple[date, str, str]]:
    """[(listing date, symbol, name)] listed on or after `since`, newest first."""
    rows = [{k.strip(): (v or "").strip() for k, v in row.items() if k} for row in csv.DictReader(io.StringIO(text))]
    dated = [(datetime.strptime(r["DATE OF LISTING"], "%d-%b-%Y").date(), r["SYMBOL"], r["NAME OF COMPANY"]) for r in rows]
    return sorted((d for d in dated if d[0] >= since), reverse=True)


def unlisted_names(brands_text: str) -> list[str]:
    """Rivals that brands.ts marks as "(unlisted)"."""
    return sorted(set(re.findall(r'"([^"(]+?) \([^")]*unlisted[^")]*\)"', brands_text)))


def look_alikes(names: list[str], listed: dict[str, dict]) -> list[str]:
    """Shares whose name starts with an "unlisted" rival's first word. Only a hint: a person decides."""
    out = []
    for name in names:
        word = re.escape(name.split()[0])
        out += [f"{name}: is it {row['name']} ({symbol})?" for symbol, row in listed.items() if re.match(rf"{word}\b", row["name"], re.I)]
    return out


def problems(tickers: list[str], listed: dict[str, dict], renames: dict[str, tuple[str, str]], recorded: dict[str, dict]) -> list[str]:
    out = []
    for ticker in tickers:
        now, before = listed.get(ticker), recorded.get(ticker)
        if not now:
            new = renames.get(ticker)
            out.append(f"{ticker}: not on NSE's list. " + (f"Renamed to {new[0]} on {new[1]}." if new else "Delisted, suspended or wrong."))
        elif not before:
            out.append(f"{ticker}: never checked. NSE says it is {now['name']}. If that is right, run with --record.")
        elif now["isin"][:7] != before["isin"][:7]:
            out.append(f"{ticker}: was {before['name']}, but NSE now gives this symbol to {now['name']}.")
    return out


def main(argv: list[str]) -> int:
    tickers = read_tickers()
    try:
        shares = download("EQUITY_L.csv")
        listed = parse_listed(shares)
        renames = parse_renames(download("symbolchange.csv"))
    except Exception as exc:  # noqa: BLE001 - NSE being down must not look like a wrong ticker
        print(f"::warning::Tickers were NOT checked today: could not read NSE's list ({exc})")
        return 0

    if "--record" in argv:
        missing = [t for t in tickers if t not in listed]
        if missing:
            print(f"Nothing recorded. Not on NSE's list: {', '.join(missing)}")
            return 1
        record = {"checkedOn": date.today().isoformat(), "source": NSE + "EQUITY_L.csv", "tickers": {t: listed[t] for t in sorted(tickers)}}
        RECORD_FILE.write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        for t in sorted(tickers):
            print(f"  {t:<12} {listed[t]['name']}")
        print(f"Recorded {len(tickers)} tickers.")
        return 0

    if "--new" in argv:
        for when, symbol, name in new_listings(shares, date.today() - timedelta(days=100)):
            print(f"  {when}  {symbol:<12} {name}")
        names = unlisted_names(TICKER_FILES[0].read_text(encoding="utf-8"))
        print(f"\nRivals we call unlisted: {', '.join(names)}")
        print("\n".join(look_alikes(names, listed)) or "None of them looks like a listed share by name.")
        print("Read the list above. A brand can list under a different company name.")
        return 0

    recorded = json.loads(RECORD_FILE.read_text(encoding="utf-8"))["tickers"]
    found = problems(tickers, listed, renames, recorded)
    for line in found:
        print(f"::error::{line}")
    print(f"{len(tickers) - len(found)}/{len(tickers)} tickers match NSE's list.")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
