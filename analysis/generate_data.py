"""Generate the SYNTHETIC StockSeen pilot dataset (fictional, for the PRD's metric design only).

Nothing here is real retailer data. It simulates a 12-week, 400-store Bengaluru pilot where
200 kirana stores get live distributor stock visibility from week 5 (treatment) and 200 do not
(control), so the North Star and input-metric SQL in analysis/sql/ has something to run on.

Output: analysis/stockseen.db (SQLite, git-ignored). Deterministic (seed 1212).
"""
from __future__ import annotations

import sqlite3
from pathlib import Path

import numpy as np
import pandas as pd

SEED = 1212
WEEKS = 12
LAUNCH_WEEK = 5  # treatment stores see live stock from this week
rng = np.random.default_rng(SEED)
OUT = Path(__file__).with_name("stockseen.db")

LOCALITIES = ["Koramangala", "HSR Layout", "BTM Layout", "Jayanagar", "Indiranagar",
              "Banashankari", "Rajajinagar", "Yeshwanthpur", "Whitefield", "Electronic City"]
CATEGORIES = {  # category: (share of lines, base shelf-out risk)
    "Staples & atta": (0.22, 0.05), "Edible oil": (0.12, 0.07), "Biscuits & snacks": (0.18, 0.09),
    "Dairy & beverages": (0.14, 0.11), "Personal care": (0.13, 0.06), "Home care": (0.11, 0.05),
    "Confectionery": (0.10, 0.12),
}
DISTRIBUTORS = [  # id, name (fictional), sync mode, typical sync lag minutes
    ("D1", "Sri Lakshmi Agencies", "DMS connector", 8),
    ("D2", "Cauvery Traders", "DMS connector", 12),
    ("D3", "Nandi Distributors", "Tally export", 45),
    ("D4", "Mysore Road Wholesale", "Tally export", 60),
    ("D5", "Udupi Brothers Agencies", "Manual sheet", 180),
    ("D6", "Garden City Supplies", "DMS connector", 10),
]


def build() -> dict[str, pd.DataFrame]:
    n_stores = 400
    stores = pd.DataFrame({
        "store_id": [f"S{i:03d}" for i in range(1, n_stores + 1)],
        "locality": rng.choice(LOCALITIES, n_stores),
        "store_size": rng.choice(["small", "medium", "large"], n_stores, p=[0.5, 0.35, 0.15]),
        "cohort": np.where(np.arange(n_stores) % 2 == 0, "treatment", "control"),
    })
    # treatment stores onboard over weeks 5-7; control never
    stores["onboard_week"] = np.where(stores.cohort == "treatment",
                                      rng.choice([5, 6, 7], n_stores, p=[0.6, 0.3, 0.1]), None)
    # some treatment stores churn (stop using) at a random week
    churn = (stores.cohort == "treatment") & (rng.random(n_stores) < 0.18)
    stores["churn_week"] = np.where(churn, rng.integers(7, 13, n_stores), None)

    dists = pd.DataFrame(DISTRIBUTORS, columns=["dist_id", "dist_name", "sync_mode", "typical_lag_min"])

    cats = list(CATEGORIES)
    cat_p = np.array([CATEGORIES[c][0] for c in cats])
    skus = pd.DataFrame({"sku_id": [f"K{i:03d}" for i in range(1, 121)],
                         "category": rng.choice(cats, 120, p=cat_p / cat_p.sum())})
    skus["unit_price_inr"] = rng.integers(20, 480, 120)

    lines, checks, outs = [], [], []
    line_id = check_id = 0
    size_lines = {"small": 14, "medium": 22, "large": 34}
    for s in stores.itertuples():
        for w in range(1, WEEKS + 1):
            active = (s.cohort == "treatment" and s.onboard_week is not None and w >= s.onboard_week
                      and (s.churn_week is None or w < s.churn_week))
            weeks_in = (w - s.onboard_week + 1) if active else 0
            p_check = min(0.25 + 0.09 * weeks_in, 0.78) if active else 0.0
            n = rng.poisson(size_lines[s.store_size])
            sku_idx = rng.integers(0, 120, n)
            for k in sku_idx:
                line_id += 1
                sku = skus.iloc[k]
                checked = rng.random() < p_check
                # distributor choice: with a live check you pick one showing stock
                d = dists.iloc[rng.integers(0, 6)]
                lag = max(1, rng.gamma(2.0, d.typical_lag_min / 2.0))
                actual_in_stock = rng.random() > 0.13  # ~13% of distributor SKU-days are actually out
                if checked:
                    check_id += 1
                    # display accuracy decays with sync lag
                    p_accurate = 0.99 if lag <= 15 else 0.96 if lag <= 60 else 0.85
                    accurate = rng.random() < p_accurate
                    shown_in = actual_in_stock if accurate else not actual_in_stock
                    checks.append((f"C{check_id:06d}", s.store_id, sku.sku_id, d.dist_id, w,
                                   round(float(lag), 1), "in_stock" if shown_in else "out",
                                   "in_stock" if actual_in_stock else "out"))
                    if not shown_in:  # switch to another distributor that shows stock
                        d = dists.iloc[rng.integers(0, 6)]
                        actual_in_stock = rng.random() > 0.05
                fill_ok = actual_in_stock and rng.random() < 0.97
                on_time = rng.random() < (0.93 if checked else 0.84)
                qty = int(rng.integers(1, 12))
                lines.append((f"L{line_id:07d}", s.store_id, sku.sku_id, d.dist_id, w, qty,
                              int(checked), int(fill_ok), int(on_time),
                              round(qty * float(sku.unit_price_inr), 2)))
            # shelf-out days for this store-week (aggregate over SKUs it stocks)
            base = 0.085
            reduction = min(0.06 * weeks_in, 0.36) if active else 0.0
            sku_weeks = size_lines[s.store_size] * 3
            days_out = rng.binomial(sku_weeks * 7, base * (1 - reduction))
            lost = days_out * rng.uniform(55, 95)
            outs.append((s.store_id, w, sku_weeks, int(days_out), round(float(lost), 2)))

    order_lines = pd.DataFrame(lines, columns=["line_id", "store_id", "sku_id", "dist_id", "week", "qty",
                                               "checked_before_order", "delivered_in_full", "on_time", "value_inr"])
    stock_checks = pd.DataFrame(checks, columns=["check_id", "store_id", "sku_id", "dist_id", "week",
                                                 "sync_lag_min", "shown_status", "actual_status"])
    shelf_outs = pd.DataFrame(outs, columns=["store_id", "week", "sku_weeks_tracked", "shelf_out_days",
                                             "est_lost_sales_inr"])

    # SYNTHETIC retailer survey (n=120) used only to illustrate the research method
    pains = ["Don't know if distributor has stock", "Salesman visits only weekly", "Too many brand apps",
             "Short-supplied orders", "Credit/payment terms", "Scheme/offer visibility"]
    weights = np.array([0.30, 0.20, 0.14, 0.17, 0.11, 0.08])
    survey = pd.DataFrame({
        "respondent_id": [f"R{i:03d}" for i in range(1, 121)],
        "locality": rng.choice(LOCALITIES, 120),
        "top_pain": rng.choice(pains, 120, p=weights),
        "orders_per_week": rng.integers(2, 9, 120),
        "distributors_used": rng.integers(3, 9, 120),
        "would_check_stock_before_ordering": rng.choice(["yes", "maybe", "no"], 120, p=[0.64, 0.24, 0.12]),
    })
    return {"stores": stores, "distributors": dists, "skus": skus, "order_lines": order_lines,
            "stock_checks": stock_checks, "shelf_outs": shelf_outs, "survey_synthetic": survey}


def main() -> None:
    tables = build()
    if OUT.exists():
        OUT.unlink()
    with sqlite3.connect(OUT) as con:
        for name, df in tables.items():
            df.to_sql(name, con, index=False)
    print(f"SYNTHETIC data written to {OUT.name}: " + ", ".join(f"{k}={len(v):,}" for k, v in tables.items()))


if __name__ == "__main__":
    main()
