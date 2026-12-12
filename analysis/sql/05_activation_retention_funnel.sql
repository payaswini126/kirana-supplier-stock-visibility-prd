-- Activation funnel for treatment stores: onboarded -> first check -> habit (3+ active weeks) -> active in week 12
WITH active_weeks AS (
  SELECT store_id, COUNT(DISTINCT week) AS weeks_with_check, MAX(week) AS last_check_week
  FROM order_lines
  WHERE checked_before_order = 1
  GROUP BY store_id
)
SELECT 'Onboarded' AS stage, COUNT(*) AS stores FROM stores WHERE cohort = 'treatment'
UNION ALL
SELECT 'Made a first stock check', COUNT(*) FROM active_weeks
UNION ALL
SELECT 'Habit: checks in 3+ weeks', COUNT(*) FROM active_weeks WHERE weeks_with_check >= 3
UNION ALL
SELECT 'Still active in week 12', COUNT(*) FROM active_weeks WHERE last_check_week = 12;
