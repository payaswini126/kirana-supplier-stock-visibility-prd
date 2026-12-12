-- North Star: Weekly Confirmed-Fill Lines (WCFL), SYNTHETIC pilot data
-- An order line counts when the retailer checked live distributor stock before ordering
-- AND the line was delivered in full AND on time. Shown per week for the treatment cohort.
SELECT ol.week,
       SUM(CASE WHEN ol.checked_before_order = 1 AND ol.delivered_in_full = 1 AND ol.on_time = 1
                THEN 1 ELSE 0 END)                                   AS confirmed_fill_lines,
       COUNT(DISTINCT CASE WHEN ol.checked_before_order = 1 THEN ol.store_id END) AS weekly_active_stores,
       COUNT(*)                                                       AS all_lines
FROM order_lines ol
JOIN stores s ON s.store_id = ol.store_id
WHERE s.cohort = 'treatment'
GROUP BY ol.week
ORDER BY ol.week;
