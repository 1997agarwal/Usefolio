"""
Fetch gold, silver, crude oil, petrol and diesel prices and write them to
public/data/commodities.json for the static site.

Usage (from the project root):
    pip install -r scripts/requirements.txt
    python scripts/fetch_commodities.py

Sources
- Petrol and diesel: daily pump prices (Indian Oil) published by the Petroleum
  Planning & Analysis Cell (PPAC), Government of India. Four metros only. Its
  terms allow reproduction if the source is acknowledged.
- Petrol and diesel elsewhere: ESTIMATES from Delhi's price and each state's tax
  rate in the PPAC table. See fuel_tax.py.
- Gold, silver, crude: international futures prices from Yahoo Finance via
  `yfinance`, converted to rupees. These are ESTIMATES. They are not MCX prices
  and not a jeweller's or city price, and the site must say so.
- Gold and silver funds: the price of one unit of a fund that trades on NSE,
  also from Yahoo Finance. A real rupee price, shown beside our estimate.

If one item fails, its previous numbers are kept with their original date, the
others are still saved, and the script exits with an error so the run shows red.
"""

from __future__ import annotations

import io
import json
import re
import sys
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urljoin

from fuel_tax import STATES, price_before_tax, pump_price

ROOT = Path(__file__).resolve().parent.parent
OUT_FILE = ROOT / "public" / "data" / "commodities.json"

PPAC_PAGE = (
    "https://ppac.gov.in/retail-selling-price-rsp-of-petrol-diesel-and-domestic-lpg/"
    "rsp-of-petrol-and-diesel-in-metro-cities-since-16-6-2017"
)
PPAC_TAX_PAGE = "https://ppac.gov.in/prices/vat-sales-tax-gst-rates"
CITIES = ["delhi", "mumbai", "chennai", "kolkata"]  # column order in the PPAC table
FUEL_MAX_AGE_DAYS = 10

OUNCE_IN_GRAMS = 31.1034768
# Import duty on gold and silver by start date: basic customs duty + AIDC. Update when the government changes it.
IMPORT_DUTY = [(date(2024, 7, 24), 6.0), (date(2026, 5, 13), 15.0)]

METALS_AND_OIL = {
    # id: (Yahoo symbol, multiplier from the quoted unit to the unit we show, import duty applies)
    "gold": ("GC=F", 10 / OUNCE_IN_GRAMS, True),  # US$ per ounce -> per 10 grams
    "silver": ("SI=F", 1000 / OUNCE_IN_GRAMS, True),  # US$ per ounce -> per kg
    "crude": ("BZ=F", 1.0, False),  # Brent, US$ per barrel
}

# One NSE-traded fund per metal, as a real rupee price to compare with our estimate.
FUNDS = {"gold": ("GOLDBEES", "Nippon India ETF Gold BeES"), "silver": ("SILVERBEES", "Nippon India Silver ETF")}
FUND_MAX_AGE_DAYS = 10

Series = list[tuple[date, float]]  # oldest first


def duty_on(day: date) -> float:
    rate = IMPORT_DUTY[0][1]
    for start, percent in IMPORT_DUTY:
        if day >= start:
            rate = percent
    return rate


def weekly(series: Series) -> list[dict]:
    """One point per week for the last 12 months, always ending on the latest day."""
    if not series:
        return []
    by_day = dict(series)
    days = sorted(by_day)
    latest, start = days[-1], days[-1] - timedelta(days=364)
    out = []
    target = latest
    while target >= start:
        earlier = [d for d in days if target - timedelta(days=6) <= d <= target]
        if earlier:
            out.append({"date": earlier[-1].isoformat(), "close": round(by_day[earlier[-1]], 2)})
        target -= timedelta(days=7)
    return out[::-1]


def in_rupees(usd: Series, fx: Series, multiplier: float, dutiable: bool) -> Series:
    """Convert each day with that day's exchange rate (or the last one before it) and that day's duty."""
    out = []
    i = -1
    for day, price in usd:
        while i + 1 < len(fx) and fx[i + 1][0] <= day:
            i += 1
        if i < 0:
            continue
        duty = duty_on(day) if dutiable else 0.0
        out.append((day, price * multiplier * fx[i][1] * (1 + duty / 100)))
    return out


def parse_fuel(text: str) -> dict[str, dict[str, Series]]:
    """Read the PPAC table: date, petrol in four cities, date, diesel in four cities."""
    header = " ".join(c.capitalize() for c in CITIES)
    if f"{header} {header}" not in re.sub(r"\s+", " ", text):
        raise ValueError("the PPAC table no longer has the expected city columns")
    number = r"\s+(\d+\.\d+)"
    day = r"(\d{1,2}-[A-Z][a-z]{2}-\d{2})"
    rows = re.findall(rf"{day}{number * 4}\s+{day}{number * 4}", text)
    out: dict[str, dict[str, Series]] = {f: {c: [] for c in CITIES} for f in ("petrol", "diesel")}
    for row in rows:
        for fuel, cells in (("petrol", row[:5]), ("diesel", row[5:])):
            when = datetime.strptime(cells[0], "%d-%b-%y").date()
            for city, value in zip(CITIES, cells[1:]):
                price = float(value)
                if not 30 < price < 300:
                    raise ValueError(f"unlikely {fuel} price {price} in {city} on {when}")
                out[fuel][city].append((when, price))
    for by_city in out.values():
        for series in by_city.values():
            series.sort()
            if len(series) < 300:
                raise ValueError(f"only {len(series)} days of prices found in the PPAC table")
    return out


def download(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; daily-price-reader)"})
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read()


def latest_fuel_date(by_city: dict[str, Series]) -> date:
    """The oldest of the cities' newest prices, so one stale city is not hidden by the others."""
    return min(by_city[c][-1][0] for c in CITIES)


def check_fuel_fresh(by_city: dict[str, Series], today: date) -> date:
    latest = latest_fuel_date(by_city)
    if (today - latest).days > FUEL_MAX_AGE_DAYS:
        raise ValueError(f"at least one city's newest PPAC price is from {latest}")
    return latest


def fetch_fuel(today: date) -> dict[str, dict]:
    from pypdf import PdfReader  # imported here so the offline tests run without it

    page = download(PPAC_PAGE).decode("utf-8", "replace")
    link = re.search(r"""["']([^"']+Metro[^"']*\.pdf)["']""", page)
    if not link:
        raise ValueError("no metro price PDF linked from the PPAC page")
    reader = PdfReader(io.BytesIO(download(urljoin(PPAC_PAGE, link.group(1)))))
    # Newest first, about 100 days per page, so six pages cover more than a year.
    table = parse_fuel("\n".join(p.extract_text() for p in reader.pages[:6]))
    out = {}
    for fuel, by_city in table.items():
        latest = check_fuel_fresh(by_city, today)
        out[fuel] = {
            "asOf": latest.isoformat(),
            "byCity": {c: {"price": s[-1][1], "priceHistory": weekly(s)} for c, s in by_city.items()},
        }
    return out


def read_tax_table(content: bytes) -> dict[str, tuple[str, str]]:
    """{state: (petrol wording, diesel wording)} from the PPAC spreadsheet."""
    import xlrd  # imported here so the offline tests run without it

    sheet = xlrd.open_workbook(file_contents=content).sheet_by_index(0)
    out: dict[str, tuple[str, str]] = {}
    last = ""
    for r in range(sheet.nrows):
        state, petrol, diesel = (re.sub(r"\s+", " ", str(sheet.cell_value(r, c))).strip() for c in range(3))
        if state:
            out[state] = (petrol, diesel)
            last = state
        elif last and (petrol or diesel):  # wording that runs on to the next row
            out[last] = (f"{out[last][0]} {petrol}".strip(), f"{out[last][1]} {diesel}".strip())
    return out


def estimate_by_state(delhi: dict[str, float], table: dict[str, tuple[str, str]]) -> tuple[dict[str, dict], list[str]]:
    """Returns (estimates, states left out because their tax wording changed)."""
    _, _, delhi_petrol, _, delhi_diesel = STATES["Delhi"]
    base = {
        "petrol": price_before_tax(delhi["petrol"], "petrol", delhi_petrol),
        "diesel": price_before_tax(delhi["diesel"], "diesel", delhi_diesel),
    }
    out, changed = {}, []
    for state, (name, petrol_text, petrol_tax, diesel_text, diesel_tax) in STATES.items():
        if table.get(name) != (petrol_text, diesel_text):
            changed.append(state)
            continue
        out[state] = {
            "petrol": round(pump_price(base["petrol"], "petrol", petrol_tax), 2),
            "diesel": round(pump_price(base["diesel"], "diesel", diesel_tax), 2),
        }
    if "Delhi" in changed:
        raise ValueError("Delhi's tax changed, so no state can be estimated. Update fuel_tax.py")
    return out, changed


def fetch_tax_table() -> dict[str, tuple[str, str]]:
    page = download(PPAC_TAX_PAGE).decode("utf-8", "replace")
    link = re.search(r"""["'](https://ppac\.gov\.in/uploads/page-images/[^"']*SalesTax[^"']*\.xls)["']""", page)
    if not link:
        raise ValueError("no state tax spreadsheet linked from the PPAC page")
    return read_tax_table(download(link.group(1)))


def yahoo_daily(symbol: str) -> Series:
    import yfinance as yf  # imported here so the offline tests run without it

    closes = yf.Ticker(symbol).history(period="1y")["Close"].dropna()
    if len(closes) < 200:
        raise ValueError(f"only {len(closes)} days of prices for {symbol}")
    return [(idx.date(), float(v)) for idx, v in closes.items()]


def fetch_estimate(item: str, fx: Series) -> dict:
    symbol, multiplier, dutiable = METALS_AND_OIL[item]
    usd = yahoo_daily(symbol)
    rupees = in_rupees(usd, fx, multiplier, dutiable)
    day, price = rupees[-1]
    return {
        "asOf": day.isoformat(),
        "price": round(price, 2),
        "usdPrice": round(usd[-1][1], 2),
        "usdInr": round([rate for d, rate in fx if d <= day][-1], 2),
        "dutyPercent": duty_on(day) if dutiable else 0.0,
        "priceHistory": weekly(rupees),
    }


def fetch_fund(item: str, today: date) -> dict:
    ticker, name = FUNDS[item]
    series = yahoo_daily(f"{ticker}.NS")
    day, price = series[-1]
    if (today - day).days > FUND_MAX_AGE_DAYS:  # a renamed fund keeps its last price for ever
        raise ValueError(f"{ticker} last traded on {day}")
    return {"ticker": ticker, "name": name, "asOf": day.isoformat(), "price": round(price, 2), "priceHistory": weekly(series)}


def main() -> int:
    previous = json.loads(OUT_FILE.read_text(encoding="utf-8")) if OUT_FILE.exists() else {}
    items: dict[str, dict] = dict(previous.get("items", {}))
    failures: list[str] = []

    try:
        items.update(fetch_fuel(date.today()))
    except Exception as exc:  # noqa: BLE001 - one source failing must not lose the others
        failures.append(f"petrol and diesel: {exc}")
    try:
        delhi = {f: items[f]["byCity"]["delhi"]["price"] for f in ("petrol", "diesel")}
        states, changed = estimate_by_state(delhi, fetch_tax_table())
        items["fuelByState"] = {"asOf": items["petrol"]["asOf"], "states": states}
        if changed:
            failures.append(f"fuel estimates for {', '.join(changed)}: the tax wording changed, so they are left out. Update fuel_tax.py")
    except Exception as exc:  # noqa: BLE001
        failures.append(f"fuel estimates by state: {exc}")
    try:
        fx = yahoo_daily("INR=X")
    except Exception as exc:  # noqa: BLE001
        failures.append(f"gold, silver and crude (exchange rate): {exc}")
    else:
        for item in METALS_AND_OIL:
            try:
                fund = items.get(item, {}).get("fund")
                items[item] = {**fetch_estimate(item, fx), **({"fund": fund} if fund else {})}
            except Exception as exc:  # noqa: BLE001
                failures.append(f"{item}: {exc}")
    for item in FUNDS:
        if item not in items:
            continue
        try:
            items[item] = {**items[item], "fund": fetch_fund(item, date.today())}
        except Exception as exc:  # noqa: BLE001
            failures.append(f"{item} fund: {exc}")

    for name, data in items.items():
        if "states" in data:
            shown = f"estimates for {len(data['states'])} states and territories"
        else:
            shown = data.get("price") or {c: v["price"] for c, v in data["byCity"].items()}
        print(f"  {name:<11} {data['asOf']}  {shown}")
    for failure in failures:
        print(f"FAILED {failure}")
    if failures:
        print("Older numbers are kept for anything that could not be fetched.")

    if items != previous.get("items"):
        payload = {
            "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "sources": {
                "fuel": "Petroleum Planning & Analysis Cell (PPAC), Government of India. Indian Oil pump prices.",
                "estimates": "International futures prices from Yahoo Finance (unofficial), converted to rupees. Not MCX prices.",
            },
            "items": items,
        }
        OUT_FILE.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"Wrote {OUT_FILE.relative_to(ROOT)}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
