"""Tests for the refresh safety rules. No network calls.

Run from the project root: python -m unittest discover -s scripts
"""

import json
import tempfile
import unittest
from datetime import date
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


class PayoutTests(unittest.TestCase):
    TODAY = date(2026, 12, 29)

    def test_dividends_and_split(self):
        import pandas as pd

        days = pd.to_datetime(["2022-06-06", "2025-12-01", "2026-02-04", "2026-05-27", "2026-06-04"])
        actions = pd.DataFrame({"Dividends": [1.0, 9.0, 6.5, 8.0, 0.0], "Stock Splits": [2.0, 0, 0, 0, 1.5]}, index=days)
        self.assertEqual(ff.payouts(actions, self.TODAY), (14.5, {"date": "2026-06-04", "ratio": 1.5}))
        self.assertEqual(ff.payouts(actions[["Dividends"]], self.TODAY), (14.5, None))
        self.assertEqual(ff.payouts(None, self.TODAY), (0, None))

    def test_next_results(self):
        cal = {"Earnings Date": [date(2026, 10, 1), date(2027, 1, 28)], "Is Earnings Date Estimate": True}
        self.assertEqual(ff.next_results(cal, self.TODAY), {"date": "2027-01-28", "estimate": True})
        self.assertIsNone(ff.next_results({"Earnings Date": []}, self.TODAY))
        self.assertIsNone(ff.next_results(None, self.TODAY))

    def test_an_extra_that_fails_does_not_lose_the_company(self):
        self.assertEqual(ff.optional(lambda: {}["x"], "none"), "none")

    def test_a_lost_connection_or_rate_limit_is_tried_again(self):
        for message in ("429", "Failed to perform, curl: (7) Failed to connect"):
            with self.assertRaises(RuntimeError):
                ff.optional(mock.Mock(side_effect=RuntimeError(message)))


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

    def test_new_company_without_yearly_profit_is_accepted(self):  # OYO
        stocks, bad = ff.merge({"A": {**good("A"), "netIncomeCrore": {}}}, {}, NOW)
        self.assertEqual((stocks["A"]["price"], bad), (100.0, []))

    def test_years_yahoo_drops_are_kept_up_to_six(self):
        old = {**good("A"), "revenueCrore": {"2025": 9.0, "2023": 3.0, "2022": 2.0, "2020": 1.0}}
        new = {**good("A"), "revenueCrore": {"2026": 6.0, "2025": 5.0, "2024": 4.0}}
        self.assertEqual(ff.keep_older_years(new, old)["revenueCrore"], {"2026": 6.0, "2025": 5.0, "2024": 4.0, "2023": 3.0, "2022": 2.0})
        dollars = {"reportedCurrency": "USD", "fxRateToInr": 80.0}
        moved = ff.keep_older_years({**new, **dollars, "fxRateToInr": 88.0}, {**old, **dollars})
        self.assertEqual(moved["revenueCrore"]["2023"], 3.3)
        self.assertEqual(ff.keep_older_years(new, {**old, **dollars}), new)  # the reporting currency changed

    def test_failure_without_old_data_stays_an_error(self):
        stocks, bad = ff.merge({"A": failed("A")}, {}, NOW)
        self.assertEqual((stocks["A"]["error"], bad), ("blocked", ["A"]))


class RunTests(unittest.TestCase):
    """Runs main() with a fake fetch and a temporary output file."""

    def run_main(self, failing, nifty=None, old_nifty=None, old_5y=None):
        tickers = [f"T{i}" for i in range(20)]
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "fundamentals.json"
            out_5y = Path(tmp) / "history5y.json"
            before = {"generatedAt": OLD_TIME, "stocks": {t: good(t) for t in tickers}}
            if old_nifty is not None:
                before["niftyHistory"] = old_nifty
            out.write_text(json.dumps(before), encoding="utf-8")
            if old_5y is not None:
                out_5y.write_text(json.dumps({"generatedAt": OLD_TIME, "series": old_5y}), encoding="utf-8")
            with mock.patch.multiple(
                ff,
                ROOT=Path(tmp),
                OUT_FILE=out,
                HISTORY_5Y_FILE=out_5y,
                PAUSE_SECONDS=0,
                read_tickers=lambda: tickers,
                fetch_one=lambda s: failed(s) if s in failing else good(s, 120.0),
                fetch_nifty_history=nifty or (lambda: []),
            ), mock.patch("builtins.print"):
                code = ff.main()
            saved_5y = json.loads(out_5y.read_text(encoding="utf-8")) if out_5y.exists() else None
            return code, json.loads(out.read_text(encoding="utf-8")), before, saved_5y

    def test_a_few_failures_still_refresh(self):
        code, after, _, _ = self.run_main({"T7", "T8"})  # exactly 90% fresh
        self.assertEqual(code, 0)
        self.assertEqual((after["stocks"]["T0"]["price"], after["stocks"]["T7"]["price"]), (120.0, 100.0))

    def test_too_many_failures_leave_the_file_alone(self):
        code, after, before, _ = self.run_main({"T7", "T8", "T9"})
        self.assertEqual((code, after), (1, before))

    def test_blocked_from_the_start_leaves_the_file_alone(self):
        code, after, before, _ = self.run_main({f"T{i}" for i in range(20)})
        self.assertEqual((code, after), (1, before))

    def test_nifty_failure_keeps_previous_and_still_writes(self):
        prev_nifty = [{"date": "2026-01-01", "close": 24000.0}]
        def boom():
            raise RuntimeError("Nifty timeout")
        code, after, _, _ = self.run_main(set(), nifty=boom, old_nifty=prev_nifty)
        self.assertEqual(code, 0)
        self.assertEqual(after["niftyHistory"], prev_nifty)
        self.assertEqual(after["stocks"]["T0"]["price"], 120.0)

    def test_empty_5y_keeps_previous_series_and_strips_from_main_file(self):
        prev_5y = {"T0": [{"date": "2022-01-01", "close": 50.0}]}
        code, after, _, saved_5y = self.run_main(set(), old_5y=prev_5y)
        self.assertEqual(code, 0)
        self.assertTrue(after["has5y"])
        self.assertNotIn("priceHistory5y", after["stocks"]["T0"])
        self.assertEqual(saved_5y["series"]["T0"], prev_5y["T0"])

    def test_missed_split_is_fixed_once_and_real_falls_are_kept(self):
        week = lambda *closes: [{"date": f"2026-01-{i + 1:02d}", "close": c} for i, c in enumerate(closes)]
        closes = lambda s: [p["close"] for p in s]
        self.assertEqual(closes(ff.fix_missed_splits(week(300.0, 303.0, 200.0, 210.0), [("2026-06-01", 1.5)])), [200.0, 202.0, 200.0, 210.0])
        self.assertEqual(closes(ff.fix_missed_splits(week(300.0, 200.0), [])), [300.0, 200.0])  # no split: a real fall
        self.assertEqual(closes(ff.fix_missed_splits(week(300.0, 240.0), [("2026-06-01", 1.5)])), [300.0, 240.0])  # wrong size
        self.assertEqual(closes(ff.fix_missed_splits(week(300.0, 200.0), [("2025-06-01", 1.5)])), [300.0, 200.0])  # after the split

    def test_prices_before_a_demerger_are_dropped(self):
        series = [{"date": "2025-10-06", "close": 679.0}, {"date": "2025-10-13", "close": 396.0}, {"date": "2025-10-20", "close": 400.0}]
        self.assertEqual(ff.comparable("TMPV", series), series[1:])
        with mock.patch("builtins.print") as said:
            self.assertEqual(ff.comparable("T0", series), series)
        said.assert_called_once()

    def test_last_year_slices_5y_down_to_365_days(self):
        series = [{"date": "2024-01-01", "close": 10.0}, {"date": "2026-01-01", "close": 20.0}, {"date": "2026-12-29", "close": 30.0}]
        self.assertEqual(ff.last_year(series), [{"date": "2026-01-01", "close": 20.0}, {"date": "2026-12-29", "close": 30.0}])


if __name__ == "__main__":
    unittest.main()
