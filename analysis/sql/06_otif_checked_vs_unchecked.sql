-- Does checking first help? OTIF and short-supply for checked vs unchecked lines (treatment, weeks 5-12)
SELECT CASE WHEN ol.checked_before_order = 1 THEN 'Checked live stock' ELSE 'Ordered blind' END AS line_type,
       COUNT(*)                                                                                AS lines,
       ROUND(100.0 * AVG(CASE WHEN ol.delivered_in_full = 1 AND ol.on_time = 1 THEN 1.0 ELSE 0.0 END), 1) AS otif_pct,
       ROUND(100.0 * AVG(CASE WHEN ol.delivered_in_full = 0 THEN 1.0 ELSE 0.0 END), 1)          AS short_supplied_pct
FROM order_lines ol
JOIN stores s ON s.store_id = ol.store_id
WHERE s.cohort = 'treatment' AND ol.week >= 5
GROUP BY CASE WHEN ol.checked_before_order = 1 THEN 'Checked live stock' ELSE 'Ordered blind' END
ORDER BY line_type;
