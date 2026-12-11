-- Run in a directory containing sample-orders.csv and order-revisions.csv.
-- Keep IDs as text, including leading zeroes. Compare the raw field values.
WITH combined AS (
    SELECT order_id, line_id, pickup_date, sku, quantity, status, filename
    FROM read_csv(['sample-orders.csv', 'order-revisions.csv'],
                  header = true, all_varchar = true,
                  union_by_name = true, filename = true)
),
by_key AS (
    SELECT order_id, line_id, count(*) AS copies,
           count(DISTINCT (pickup_date, sku, quantity, status)) AS variants,
           string_agg(DISTINCT filename, ', ' ORDER BY filename) AS sources
    FROM combined
    GROUP BY order_id, line_id
)
SELECT order_id, line_id, copies, variants,
       CASE WHEN nullif(trim(order_id), '') IS NULL
              OR nullif(trim(line_id), '') IS NULL THEN 'missing key'
            WHEN variants > 1 THEN 'review'
            WHEN copies > 1 THEN 'repeat'
            ELSE 'single' END AS finding,
       sources
FROM by_key
ORDER BY order_id, line_id;
