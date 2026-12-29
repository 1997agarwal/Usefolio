"""Tests for the commodity conversions and the PPAC table reader. No network calls."""

import json
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest import mock

import fetch_commodities as fc
import fuel_tax as ft

HEADER = "Table Posted: 29-Dec-26\nDelhi Mumbai Chennai Kolkata Delhi Mumbai Chennai Kolkata\n"


def table(days=320, petrol="102.12 111.21 107.77 113.51"):
    rows = []
    for i in range(days):
        d = (date(2026, 12, 29) - timedelta(days=i)).strftime("%d-%b-%y")
        rows.append(f"{d} {petrol}   {d} 95.20  97.83 99.55 99.82")
    return HEADER + "\n".join(rows)


class FuelTests(unittest.TestCase):
    def test_cities_and_fuels_are_not_mixed_up(self):
        out = fc.parse_fuel(table())
        self.assertEqual(out["petrol"]["mumbai"][-1], (date(2026, 12, 29), 111.21))
        self.assertEqual(out["diesel"]["kolkata"][-1], (date(2026, 12, 29), 99.82))

    def test_changed_columns_are_rejected(self):
        with self.assertRaises(ValueError):
            fc.parse_fuel(table().replace("Delhi Mumbai", "Mumbai Delhi"))

    def test_silly_price_is_rejected(self):
        with self.assertRaises(ValueError):
            fc.parse_fuel(table(petrol="1021.2 111.21 107.77 113.51"))

    def test_short_table_is_rejected(self):
        with self.assertRaises(ValueError):
            fc.parse_fuel(table(days=20))

    def test_one_stale_city_is_caught_even_if_delhi_is_fresh(self):
        by_city = fc.parse_fuel(table())["petrol"]
        self.assertEqual(fc.check_fuel_fresh(by_city, date(2026, 12, 30)), date(2026, 12, 29))
        by_city["chennai"] = by_city["chennai"][:-20]  # Chennai stops 20 days early
        with self.assertRaises(ValueError):
            fc.check_fuel_fresh(by_city, date(2026, 12, 30))


class EstimateTests(unittest.TestCase):
    def test_duty_depends_on_the_day(self):
        self.assertEqual((fc.duty_on(date(2026, 5, 12)), fc.duty_on(date(2026, 5, 13))), (6.0, 15.0))

    def test_gold_conversion(self):
        # US$3110.34768 an ounce is US$1000 per 10 g; at Rs 90 and 15% duty that is Rs 1,03,500.
        day = date(2026, 12, 1)
        [(_, price)] = fc.in_rupees([(day, 3110.34768)], [(day, 90.0)], 10 / fc.OUNCE_IN_GRAMS, True)
        self.assertAlmostEqual(price, 103500, places=2)

    def test_uses_the_last_exchange_rate_before_the_day(self):
        fx = [(date(2026, 1, 1), 80.0), (date(2026, 1, 5), 99.0)]
        self.assertEqual(fc.in_rupees([(date(2026, 1, 3), 10.0)], fx, 1.0, False), [(date(2026, 1, 3), 800.0)])

    def test_weekly_covers_a_year_and_ends_on_the_latest_day(self):
        end = date(2026, 12, 29)
        points = fc.weekly([(end - timedelta(days=i), float(i)) for i in range(400)])
        self.assertEqual((len(points), points[0]["date"], points[-1]["date"]), (53, "2025-12-30", "2026-12-29"))


class FundTests(unittest.TestCase):
    def series(self, last):
        return [(last - timedelta(days=i), 100.0 + i) for i in range(300)][::-1]

    def test_fund_price_and_date(self):
        with mock.patch.object(fc, "yahoo_daily", return_value=self.series(date(2026, 12, 29))) as yahoo:
            fund = fc.fetch_fund("gold", date(2026, 12, 30))
        yahoo.assert_called_once_with("GOLDBEES.NS")
        self.assertEqual((fund["price"], fund["asOf"]), (100.0, "2026-12-29"))

    def test_fund_that_stopped_trading_is_rejected(self):
        with mock.patch.object(fc, "yahoo_daily", return_value=self.series(date(2026, 10, 23))):
            with self.assertRaises(ValueError):
                fc.fetch_fund("gold", date(2026, 12, 29))


class StateTaxTests(unittest.TestCase):
    delhi = {"petrol": 102.12, "diesel": 95.20}  # PPAC, 29 Dec 2026
    table = {name: (petrol, diesel) for name, petrol, _, diesel, _ in ft.STATES.values()}

    def test_estimates_match_the_other_metros(self):
        # Real PPAC prices for the same day. Kolkata is the weakest, about Rs 2.50 low.
        out, changed = fc.estimate_by_state(self.delhi, self.table)
        self.assertEqual(changed, [])
        for state, petrol, diesel, allowed in (
            ("Delhi", 102.12, 95.20, 0.01),
            ("Maharashtra", 111.21, 97.83, 0.2),
            ("Tamil Nadu", 107.77, 99.55, 0.2),
            ("West Bengal", 113.51, 99.82, 2.6),
        ):
            self.assertAlmostEqual(out[state]["petrol"], petrol, delta=allowed)
            self.assertAlmostEqual(out[state]["diesel"], diesel, delta=allowed)

    def test_minimum_tax_applies(self):
        self.assertGreater(ft.pump_price(40, "petrol", ft.Tax(10, minimum=20)), 60)

    def test_changed_wording_drops_only_that_state(self):
        table = {**self.table, "Karnataka": ("35% sales tax", "21.17% sales tax")}
        out, changed = fc.estimate_by_state(self.delhi, table)
        self.assertEqual((changed, "Karnataka" in out, "Kerala" in out), (["Karnataka"], False, True))

    def test_every_state_in_the_picker_has_an_estimate(self):
        picker = (fc.ROOT / "src" / "data" / "cities.ts").read_text(encoding="utf-8")
        block = picker.split("BY_STATE", 1)[1].split("};", 1)[0]
        names = {quoted or bare for quoted, bare in fc.re.findall(r'^  (?:"([^"]+)"|(\w+)): \[', block, fc.re.M)}
        self.assertEqual(names, set(ft.STATES))


class RunTests(unittest.TestCase):
    def test_one_failure_keeps_its_old_numbers_and_saves_the_rest(self):
        old_fuel = {"asOf": "2026-01-01", "byCity": {"delhi": {"price": 90.0, "priceHistory": []}}}
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "commodities.json"
            out.write_text(json.dumps({"items": {"petrol": old_fuel}}), encoding="utf-8")
            with mock.patch.multiple(
                fc,
                ROOT=Path(tmp),
                OUT_FILE=out,
                fetch_fuel=mock.Mock(side_effect=ValueError("site down")),
                fetch_tax_table=mock.Mock(side_effect=ValueError("site down")),
                yahoo_daily=lambda s: [(date(2026, 1, 2), 100.0)],
            ), mock.patch("builtins.print"):
                code = fc.main()
            items = json.loads(out.read_text(encoding="utf-8"))["items"]
        self.assertEqual((code, items["petrol"], items["crude"]["price"]), (1, old_fuel, 10000.0))


if __name__ == "__main__":
    unittest.main()
