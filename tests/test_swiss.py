from datetime import date
import io
from pathlib import Path
import sys
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from swiss import prepare

META="station_code,label,elevation\n2EN0,Engelberg,1023\n"
CSV="station_code,measure_date,hyear,HS,HN_1D\n2EN0,2024-02-28 06:00:00+00:00,2024,0,9\n"

class Swiss(unittest.TestCase):
    def test_gaps_and_zeroes(self):
        result=prepare(META,io.StringIO(CSV+"2EN0,2024-03-01 06:00:00+00:00,2024,2.5,0\n"),date(2024,3,1))
        self.assertEqual(result["sites"]["2EN0"]["days"], [0,None,2.5])
    def test_duplicates_and_bad_values(self):
        for source in (CSV+CSV.splitlines(True)[1],CSV.replace(",0,",",nan,"),CSV.replace("HS,","HN,")):
            with self.assertRaises(ValueError):
                prepare(META,io.StringIO(source),date(2024,3,1))
