-- Guardrail: is the stock we SHOW true? Accuracy and freshness by distributor sync mode
SELECT d.sync_mode,
       COUNT(*)                                                                   AS checks,
       ROUND(100.0 * AVG(CASE WHEN sc.shown_status = sc.actual_status THEN 1.0 ELSE 0.0 END), 1) AS accuracy_pct,
       ROUND(AVG(sc.sync_lag_min), 0)                                             AS avg_sync_lag_min,
       ROUND(100.0 * AVG(CASE WHEN sc.sync_lag_min <= 30 THEN 1.0 ELSE 0.0 END), 1) AS fresh_within_30min_pct
FROM stock_checks sc
JOIN distributors d ON d.dist_id = sc.dist_id
GROUP BY d.sync_mode
ORDER BY accuracy_pct DESC;
