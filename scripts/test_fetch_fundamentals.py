"""Tests for the refresh safety rules. No network calls.

Run from the project root: python -m unittest discover -s scripts
"""

import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import fetch_fundamentals as ff

OLD_TIME = "2026-01-01T00:00:00+00:00"
NOW = "2026-01-02T00:00:00+00:00"


def good(symbol, price=100.0):
    return {
        "ticker": symbol,
        "price": price,
        "netIncomeCrore": {"2026": 1.0},
        "revenueCrore": {"2026": 2.0},
        "priceHistory": [{"date": "2026-01-01", "close": price}],
        "error": None,
    }


def failed(symbol):
    return {"ticker": symbol, "error": "blocked"}


class MergeTests(unittest.TestCase):
    def test_fresh_record_replaces_old(self):
        stocks, bad = ff.merge({"A": good("A", 120.0)}, {"generatedAt": OLD_TIME, "stocks": {"A": good("A")}}, NOW)
        self.assertEqual((stocks["A"]["price"], stocks["A"]["asOf"], bad), (120.0, NOW, []))

    def test_failure_keeps_old_numbers_and_date(self):
        stocks, bad = ff.merge({"A": failed("A")}, {"generatedAt": OLD_TIME, "stocks": {"A": good("A")}}, NOW)
        self.assertEqual((stocks["A"]["price"], stocks["A"]["asOf"], bad), (100.0, OLD_TIME, ["A"]))

    def test_repeated_failure_keeps_the_original_date(self):
        old = {**good("A"), "asOf": "2025-12-01T00:00:00+00:00"}
        stocks, _ = ff.merge({"A": failed("A")}, {"generatedAt": OLD_TIME, "stocks": {"A": old}}, NOW)
        self.assertEqual(stocks["A"]["asOf"], "2025-12-01T00:00:00+00:00")

    def test_incomplete_record_does_not_replace_old(self):
        partial = {**good("A", 120.0), "netIncomeCrore": {}}
        stocks, bad = ff.merge({"A": partial}, {"generatedAt": OLD_TIME, "stocks": {"A": good("A")}}, NOW)
        self.assertEqual((stocks["A"]["price"], bad), (100.0, ["A"]))

    def test_failure_without_old_data_stays_an_error(self):
        stocks, bad = ff.merge({"A": failed("A")}, {}, NOW)
        self.assertEqual((stocks["A"]["error"], bad), ("blocked", ["A"]))


class RunTests(unittest.TestCase):
    """Runs main() with a fake fetch and a temporary output file."""

    def run_main(self, failing):
        tickers = [f"T{i}" for i in range(20)]
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "fundamentals.json"
            before = {"generatedAt": OLD_TIME, "stocks": {t: good(t) for t in tickers}}
            out.write_text(json.dumps(before), encoding="utf-8")
            with mock.patch.multiple(
                ff,
                ROOT=Path(tmp),
                OUT_FILE=out,
                PAUSE_SECONDS=0,
                read_tickers=lambda: tickers,
                fetch_one=lambda s: failed(s) if s in failing else good(s, 120.0),
            ), mock.patch("builtins.print"):
                code = ff.main()
            return code, json.loads(out.read_text(encoding="utf-8")), before

    def test_a_few_failures_still_refresh(self):
        code, after, _ = self.run_main({"T7", "T8"})  # exactly 90% fresh
        self.assertEqual(code, 0)
        self.assertEqual((after["stocks"]["T0"]["price"], after["stocks"]["T7"]["price"]), (120.0, 100.0))

    def test_too_many_failures_leave_the_file_alone(self):
        code, after, before = self.run_main({"T7", "T8", "T9"})
        self.assertEqual((code, after), (1, before))

    def test_blocked_from_the_start_leaves_the_file_alone(self):
        code, after, before = self.run_main({f"T{i}" for i in range(20)})
        self.assertEqual((code, after), (1, before))


if __name__ == "__main__":
    unittest.main()
