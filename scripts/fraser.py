"""Save a reproducible historical spring comparison for the Fraser River at Hope."""
import argparse
import datetime as dt
import json
import math
from pathlib import Path
from urllib.request import urlopen

OUT = Path(__file__).resolve().parents[1] / 'web' / 'fraser.json'
API = 'https://api.weather.gc.ca/collections/hydrometric-daily-mean/items'
STATION = '08MF005'


def read_rows(body, start, stop):
    rows = body['features']
    if body['numberMatched'] != len(rows) or not rows:
        raise ValueError('Incomplete daily response')
    values, flags = {}, {}
    for feature in rows:
        row = feature['properties']
        day = dt.date.fromisoformat(row['DATE'])
        if row['STATION_NUMBER'] != STATION or not start <= day.year <= stop:
            raise ValueError('Unexpected station or date')
        if not 3 <= day.month <= 7 or row['DISCHARGE'] is None:
            continue
        value = row['DISCHARGE']
        if not math.isfinite(value) or value < 0 or row['DATE'] in values:
            raise ValueError('Invalid discharge or repeated day')
        values[row['DATE']] = round(value, 2)
        if row.get('DISCHARGE_SYMBOL_EN'):
            flags[row['DATE']] = row['DISCHARGE_SYMBOL_EN']
    return values, flags


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path)
    parser.add_argument('--last', type=int, default=2025)
    args = parser.parse_args()
    values, flags, urls = {}, {}, []
    for year in range(1968, args.last+1, 20):
        end = min(year+19, args.last)
        url = f'{API}?STATION_NUMBER={STATION}&datetime={year}-01-01/{end}-12-31&limit=10000&f=json'
        urls.append(url)
        raw = (args.cache / f'river-{year}.json').read_bytes() if args.cache else urlopen(url, timeout=90).read()
        data, notes = read_rows(json.loads(raw), year, end)
        values.update(data)
        flags.update(notes)
    if len(values) < 8600 or (OUT.exists() and len(values) < len(json.loads(OUT.read_text())['readings'])):
        raise ValueError('Check coverage before replacing archive')
    new = dict(station=STATION, url=API, urls=urls, retrieved=dt.datetime.now(dt.timezone.utc).date().isoformat(),
               flags=dict(sorted(flags.items())), readings=sorted(values.items()))
    OUT.write_text(json.dumps(new, separators=(',', ':')) + '\n')
    print(len(values), min(values), max(values))


if __name__ == '__main__':
    main()
