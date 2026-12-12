"""Compute RICE = Reach x Impact x Confidence / Effort from docs/rice.csv and export site/data/rice.json."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
rows = []
with open(ROOT / "docs" / "rice.csv", newline="") as f:
    for r in csv.DictReader(f):
        reach, impact = float(r["reach_stores_per_qtr"]), float(r["impact"])
        conf, effort = float(r["confidence"]), float(r["effort_person_months"])
        r["rice"] = round(reach * impact * conf / effort)
        rows.append(r)
rows.sort(key=lambda r: r["rice"], reverse=True)
(ROOT / "site" / "data" / "rice.json").write_text(json.dumps(rows, indent=1))
for r in rows:
    print(f'{r["id"]:4s} {r["rice"]:6d}  {r["moscow"]:18s} {r["feature"]}')
