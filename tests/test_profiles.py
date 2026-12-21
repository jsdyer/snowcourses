import gzip
import json
from pathlib import Path
import sys
import tempfile
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from profiles import latest_comparison, publish_profiles, survey_year


class ProfileTests(unittest.TestCase):
    def test_earlier_years_have_equal_weight_and_zeros_count(self):
        readings = [[day, "04-01", None, amount, flag] for day, amount, flag in [
            ("2019-04-01", 0, ""), ("2019-04-02", 20, ""), ("2020-04-01", 30, ""),
            ("2021-04-01", 50, "EARLY/LATE"), ("2022-04-01", 12, ""), ("2023-04-01", None, "")]]
        _, period, year, row, metric, earlier, _ = latest_comparison(readings)
        self.assertEqual((period, year, row[0], metric, earlier), ("04-01", 2022, "2022-04-01", 3, [10, 30]))
        self.assertIsNone(latest_comparison(readings[:3]))
        self.assertEqual(survey_year(["2019-12-29", "01-01"]), 2020)

    def test_static_links_match_eligible_period_method_and_metric(self):
        def station(height, period="04-01", mode="Manual survey", water=100, end=2023):
            return {"name": "Creek & Lake", "mode": mode, "elevation": height,
                    "readings": [[f"{year}-{period}", period, 40, water, ""] for year in range(2020, end + 1)]}

        stations = {"A": station(1200), "B": station(1500), "C": station(1350), "D": station(1300, end=2022),
                    "E": station(1250, period="05-01"), "F": station(None, mode="Automated station"),
                    "G": station(1351, water=None), "H": station(1352, end=2021)}
        with tempfile.TemporaryDirectory() as folder:
            stage = Path(folder)
            (stage / "status.json").write_text('{"retrieved":"2023-04-12"}')
            with gzip.open(stage / "records.json.gz", "wt") as file:
                json.dump(stations, file)
            publish_profiles(stage, {"id": "snowcourses", "title": "Snow Courses", "url": "/snowcourses/"})
            pages = {file.parent.name: file.read_text() for file in stage.glob("courses/*/index.html")}
        self.assertNotIn("h", pages)
        self.assertEqual(pages["c"].count('href="../'), 2)
        self.assertIn('href="../a/">Creek &amp; Lake (A) · 2023-04-01 · 1,200 m elevation', pages["c"])
        self.assertIn('href="../b/"', pages["c"])
        self.assertIn('href="../d/">Creek &amp; Lake (D) · 2022-04-01', pages["a"])
        for key in "efg":
            self.assertNotIn('href="../', pages[key])
            self.assertNotIn("Other manual surveys", pages[key])
