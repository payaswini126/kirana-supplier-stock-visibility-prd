"""Run every query in analysis/sql/ on SQLite AND DuckDB, check both engines agree, export site/data/metrics.json.

All numbers come from the SYNTHETIC pilot in stockseen.db (python analysis/generate_data.py first).
"""
from __future__ import annotations

import json
import sqlite3
from pathlib import Path

import duckdb
import pandas as pd

HERE = Path(__file__).parent
DB = HERE / "stockseen.db"
OUT = HERE.parent / "site" / "data" / "metrics.json"


def main() -> None:
    sq = sqlite3.connect(DB)
    duck = duckdb.connect()
    for (name,) in sq.execute("SELECT name FROM sqlite_master WHERE type='table'"):
        duck.register(f"_{name}", pd.read_sql(f"SELECT * FROM {name}", sq))
        duck.execute(f"CREATE TABLE {name} AS SELECT * FROM _{name}")

    results = {}
    for f in sorted((HERE / "sql").glob("*.sql")):
        sql = f.read_text()
        a = pd.read_sql(sql, sq)
        b = duck.execute(sql).df()
        a_num, b_num = a.select_dtypes("number").to_numpy(float), b.select_dtypes("number").to_numpy(float)
        same = a.shape == b.shape and abs(a_num - b_num).max(initial=0) < 0.06
        print(f"{f.name:42s} rows={len(a):3d}  sqlite==duckdb: {same}")
        if not same:
            raise SystemExit(f"Engines disagree on {f.name}")
        results[f.stem] = json.loads(a.to_json(orient="records"))

    results["_sql"] = {f.stem: f.read_text() for f in sorted((HERE / "sql").glob("*.sql"))}
    results["_meta"] = {"data": "SYNTHETIC pilot, 400 fictional Bengaluru kirana stores, 12 weeks, seed 1212",
                        "engines": ["SQLite", "DuckDB"]}
    OUT.write_text(json.dumps(results, indent=1))
    print(f"wrote {OUT.relative_to(HERE.parent)}")


if __name__ == "__main__":
    main()
