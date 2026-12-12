-- SYNTHETIC survey (n=120): top procurement pain named by retailers
SELECT top_pain, COUNT(*) AS respondents,
       ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM survey_synthetic), 1) AS share_pct
FROM survey_synthetic
GROUP BY top_pain
ORDER BY respondents DESC;
