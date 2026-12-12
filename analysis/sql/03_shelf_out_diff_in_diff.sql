-- Primary outcome: shelf-out rate (shelf-out SKU-days / tracked SKU-days)
-- Baseline weeks 1-4 vs steady-state weeks 9-12, treatment vs control (difference-in-differences)
WITH rates AS (
  SELECT s.cohort,
         CASE WHEN so.week <= 4 THEN 'baseline' WHEN so.week >= 9 THEN 'steady_state' END AS period,
         100.0 * SUM(so.shelf_out_days) / SUM(so.sku_weeks_tracked * 7)                   AS shelf_out_pct,
         SUM(so.est_lost_sales_inr) / COUNT(DISTINCT so.store_id) / 4.0                   AS lost_sales_per_store_week
  FROM shelf_outs so
  JOIN stores s ON s.store_id = so.store_id
  WHERE so.week <= 4 OR so.week >= 9
  GROUP BY s.cohort, CASE WHEN so.week <= 4 THEN 'baseline' WHEN so.week >= 9 THEN 'steady_state' END
)
SELECT cohort, period, ROUND(shelf_out_pct, 2) AS shelf_out_pct,
       ROUND(lost_sales_per_store_week, 0)     AS lost_sales_inr_per_store_week
FROM rates
ORDER BY cohort, period;
