"""SLF manual snow height archive. One daily slot per site, null for missing."""
import csv
from datetime import date, datetime, timedelta, timezone
import gzip
import io
import json
from pathlib import Path
from urllib.request import Request, urlopen

BASE = "https://measurement-data.slf.ch/study-plot/"
DAY = date(1970, 1, 1)


def prepare(stations, observations, today):
    sites = {}
    for item in csv.DictReader(io.StringIO(stations)):
        code = item["station_code"]
        if not code or code in sites or not item["label"].strip():
            raise ValueError("Check SLF study plot metadata")
        sites[code] = dict(name=item["label"], elevation=int(item["elevation"]), start=None, days=[])
    reader = csv.reader(observations)
    if next(reader)[:4] != ["station_code", "measure_date", "hyear", "HS"]:
        raise ValueError("Check the SLF snow depth column")
    last, count = date.min, 0
    for code, stamp, _, snow, *_ in reader:
        if not snow.strip():
            continue
        station = sites[code]
        measured = date.fromisoformat(stamp[:10])
        depth = float(snow)
        if not 0 <= depth < 2000 or measured > today or measured.year < 1800 or stamp[10:] != " 06:00:00+00:00":
            raise ValueError("Check SLF height or time")
        day = (measured - DAY).days
        if station["start"] is None:
            station["start"] = day
        offset = day - station["start"]
        days = station["days"]
        if offset < 0:
            days[:0] = [None] * (-offset)
            offset = 0
            station["start"] = day
        if offset >= len(days):
            days.extend([None] * (offset + 1 - len(days)))
        if days[offset] is not None:
            raise ValueError(f"Repeated measurement {code} on {measured}")
        days[offset] = int(depth) if depth.is_integer() else depth
        last = max(last, measured)
        count += 1
    sites = {k: s for k, s in sites.items() if s["days"]}
    return dict(retrieved=today.isoformat(), latest=last.isoformat(), count=count, sites=sites)


def fetch(path):
    req = Request(BASE + path, headers={"User-Agent": "CoolCode Snow Courses (+https://coolcode.ca/snowcourses/)"})
    return urlopen(req, timeout=150)


def update(path, today=None):
    today = today or datetime.now(timezone.utc).date()
    dest = Path(path) / "alps.json.gz"
    old = {}
    if dest.exists():
        with gzip.open(dest, "rt") as src:
            old = json.load(src)
        if today - date.fromisoformat(old["retrieved"]) < timedelta(days=30):
            return
    with fetch("stations.csv") as f:
        metadata = f.read().decode("utf-8-sig")
    with fetch("data/all-stations.csv") as f:
        new = prepare(metadata, io.TextIOWrapper(f, encoding="utf-8-sig", newline=""), today)
    if (len(new["sites"]) < 100 or new["count"] < max(1700000, old.get("count", 0) * 0.99)
            or old.get("latest", "") > new["latest"] or old.get("sites", {}).keys() - new["sites"].keys()):
        raise ValueError("SLF archive lost coverage")
    temp = dest.with_suffix(".tmp")
    temp.write_bytes(gzip.compress(json.dumps(new, ensure_ascii=False, separators=(",", ":")).encode(), compresslevel=6, mtime=0))
    temp.replace(dest)
