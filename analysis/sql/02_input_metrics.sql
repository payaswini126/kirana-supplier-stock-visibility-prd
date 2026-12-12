-- Input metrics per cohort and week: check-before-order rate and OTIF (in full + on time)
SELECT s.cohort,
       ol.week,
       ROUND(100.0 * AVG(ol.checked_before_order), 1)                       AS check_rate_pct,
       ROUND(100.0 * AVG(CASE WHEN ol.delivered_in_full = 1 AND ol.on_time = 1
                              THEN 1.0 ELSE 0.0 END), 1)                    AS otif_pct
FROM order_lines ol
JOIN stores s ON s.store_id = ol.store_id
GROUP BY s.cohort, ol.week
ORDER BY s.cohort, ol.week;
