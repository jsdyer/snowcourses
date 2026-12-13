import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from fraser import STATION,read_rows

class FraserTest(unittest.TestCase):
    def test_public_flags_and_invalid_pages(self):
        feature={'properties':dict(STATION_NUMBER=STATION,DATE='2022-04-01',DISCHARGE=1250,DISCHARGE_SYMBOL_EN='Estimated')}
        page=dict(numberMatched=1,features=[feature])
        self.assertEqual(read_rows(page,2008,2025),({'2022-04-01':1250},{'2022-04-01':'Estimated'}))
        with self.assertRaises(ValueError):read_rows(page,2008,2018)
        with self.assertRaises(ValueError):read_rows(dict(page,numberMatched=2),2008,2025)
        with self.assertRaises(ValueError):read_rows(dict(page,numberMatched=2,features=[feature,feature]),2008,2025)
