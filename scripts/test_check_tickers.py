"""Tests for the NSE ticker check. No network calls."""

import json
import unittest
from datetime import date
from unittest import mock

import check_tickers as ct
from fetch_fundamentals import read_tickers

LISTED = {"ITC": {"name": "ITC Limited", "isin": "INE154A01025"}, "ICICILIFE": {"name": "ICICI Life Insurance Limited", "isin": "INE726G01019"}}
RENAMES = {"ICICIPRULI": ("ICICILIFE", "23-OCT-2026")}


class TickerCheckTests(unittest.TestCase):
    def test_every_ticker_in_the_app_has_been_checked(self):
        recorded = json.loads(ct.RECORD_FILE.read_text(encoding="utf-8"))["tickers"]
        self.assertEqual(sorted(set(read_tickers()) ^ set(recorded)), [])

    def test_matching_ticker_passes_even_after_a_share_split(self):
        # A split changes the end of the ISIN, not the company part.
        self.assertEqual(ct.problems(["ITC"], LISTED, RENAMES, {"ITC": {"name": "ITC Limited", "isin": "INE154A01017"}}), [])

    def test_renamed_ticker_names_the_new_symbol(self):
        [line] = ct.problems(["ICICIPRULI"], LISTED, RENAMES, {"ICICIPRULI": LISTED["ICICILIFE"]})
        self.assertIn("Renamed to ICICILIFE on 23-OCT-2026", line)

    def test_symbol_given_to_another_company_is_caught(self):
        [line] = ct.problems(["ITC"], LISTED, RENAMES, {"ITC": {"name": "Other", "isin": "INE999Z01011"}})
        self.assertIn("now gives this symbol to ITC Limited", line)

    def test_new_ticker_must_be_recorded(self):
        self.assertEqual(len(ct.problems(["ITC"], LISTED, RENAMES, {})), 1)

    def test_nse_files_are_read(self):
        head = "SYMBOL,NAME OF COMPANY, SERIES, DATE OF LISTING, PAID UP VALUE, MARKET LOT, ISIN NUMBER, FACE VALUE\n"
        rows = "".join(f"S{i},Company {i},EQ,01-JAN-2020,1,1,INE{i:06}011,1\n" for i in range(1200))
        self.assertEqual(ct.parse_listed(head + rows)["S7"], {"name": "Company 7", "isin": "INE000007011"})
        with self.assertRaises(ValueError):
            ct.parse_listed(head + "ITC,ITC Limited,EQ,01-JAN-2020,1,1,INE154A01025,1\n")
        self.assertEqual(ct.parse_renames("NAME,OLD,NEW,DATE\nX, ICICIPRULI,ICICILIFE,23-OCT-2026\n")["ICICIPRULI"], RENAMES["ICICIPRULI"])

    def test_new_listings_and_unlisted_rivals(self):
        text = "SYMBOL,NAME OF COMPANY, SERIES, DATE OF LISTING, ISIN NUMBER\nOLD,Old Ltd,EQ,01-JAN-2020,X\nJPL,Jio Platforms Limited,EQ,28-OCT-2026,Y\n"
        self.assertEqual(ct.new_listings(text, date(2026, 10, 1)), [(date(2026, 10, 28), "JPL", "Jio Platforms Limited")])
        names = ct.unlisted_names('competitors: ["Zepto (unlisted)", "BigBasket (Tata, unlisted)", "Swiggy", "Jio (unlisted)"]')
        self.assertEqual(names, ["BigBasket", "Jio", "Zepto"])
        self.assertEqual(ct.look_alikes(names, {"JPL": {"name": "Jio Platforms Limited"}, "X": {"name": "Jiolike Ltd"}}), ["Jio: is it Jio Platforms Limited (JPL)?"])

    def test_nse_being_down_is_a_warning_not_a_wrong_ticker(self):
        with mock.patch.object(ct, "download", side_effect=OSError("403")), mock.patch("builtins.print") as out:
            self.assertEqual(ct.main([]), 0)
        self.assertIn("NOT checked", out.call_args[0][0])


if __name__ == "__main__":
    unittest.main()
