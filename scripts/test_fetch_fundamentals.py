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


class CheckedSizeTests(unittest.TestCase):
    """Real cases from 29 Dec 2026, in crore. checked_size works in any one unit."""

    def test_yahoo_is_kept_when_everything_agrees(self):
        self.assertEqual(ff.checked_size(846.0, 18.5, 1305922, 80102, 1543.6, 1539.0), (18.5, 1305922))

    def test_wrong_yahoo_pe_is_replaced(self):  # Varun Beverages
        pe, cap = ff.checked_size(415.8, 143.8, 140613, 3470, 338.2, 338.2)
        self.assertEqual((round(pe, 1), cap), (40.5, 140613))

    def test_share_count_from_before_a_bonus_issue_is_not_used(self):  # LIC
        pe, cap = ff.checked_size(401.85, 8.2, 254107, 67362, 632.5, 1265.0)
        self.assertEqual((pe, round(cap)), (8.2, 508340))

    def test_loss_has_no_pe(self):
        self.assertEqual(ff.checked_size(209.0, 12.0, 54872, -3578, 262.3, 261.0), (None, 54872))

    def test_missing_size_is_worked_out(self):  # TCS, when Yahoo leaves it out
        pe, cap = ff.checked_size(2462.6, 17.3, None, 51608, 361.8, 362.0)
        self.assertEqual((pe, round(cap)), (17.3, 890969))

    def test_no_agreement_shows_nothing(self):
        self.assertEqual(ff.checked_size(100.0, 50.0, 1000, 100, 10.0, 30.0), (None, 1000))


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
