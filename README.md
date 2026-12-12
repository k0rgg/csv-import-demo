# Compare CSV orders and catch duplicates before import

[Compare two CSV files in your browser](https://k0rgg.github.io/csv-import-demo/compare-csv.html) · [Try the PostgreSQL example](https://k0rgg.github.io/csv-import-demo/postgresql-csv.html) · [Get a private estimate](https://docs.google.com/forms/d/e/1FAIpQLSeikvgR26LeVB6QU0quxr7rBZbHZdFQaxpdaVUfQMeWZ-RUKw/viewform?usp=header)

Your supplier sends a second order file. Some rows overlap, a quantity has changed, and the columns have moved. Which orders should you check before running the import?

Choose **Try sample orders** in the [free comparison tool](https://k0rgg.github.io/csv-import-demo/compare-csv.html). It matches each line using both `order_id` and `line_id`. The example compares [six original rows](sample-orders.csv) with [four later rows](order-revisions.csv).

| Finding | What the sample shows | What to check |
| --- | --- | --- |
| Changed value | B01, line 1 goes from 3 to 8 | Confirm the new quantity before replacing the original. |
| Exact repeats | B02 appears twice in the first file. B04 appears once in each. | Count each line once if the order and line IDs are unique together. |
| Distinct IDs | `0001` and `1` stay separate | Keep identifiers as text when you import them. |

Files stay in your browser. The tool accepts comma-separated UTF-8 files up to 2 MB, 10,000 data rows and 100 columns each. The JSON download includes source values, so keep it private. To check the same sample in DuckDB, run [order-check.sql](order-check.sql) beside the two CSV files.

## Reproduce a retry in Python and SQLite

The [bakery demo](https://k0rgg.github.io/csv-import-demo/#bakery) replays the output of [import_orders.py](import_orders.py). To run it locally, use a fresh SQLite file and run this command twice from the repository root.

```sh
python3 import_orders.py sample-orders.csv --db prep.sqlite --day 2026-12-12
```

The first run adds five unique lines and skips one identical repeat. The prep list has five lemon tarts and two seeded loaves. Running the same command again adds zero lines and leaves the prep quantities unchanged. A changed line under a stored order ID and line ID stops the batch and rolls back new rows in that batch.

## Choose a next step

- **Test a specific problem for free.** Run the [four-row SQL check](https://k0rgg.github.io/csv-import-demo/postgresql-csv.html) to find two incorrect orders even when the totals match.
- **Build your own import.** The [PostgreSQL CSV Import Kit on Gumroad](https://vividly545.gumroad.com/l/postgresql-csv-kit) costs US$59 once. It includes 10 runnable checks, 40 additional reference cases and a staging example in English and Korean.
- **Ask Vox Light to set up the import.** A pilot starts at US$120 for one file format and one destination. It includes a script, a rerun test and a check that stops conflicting rows.

## Request a quote

[Request a private estimate](https://docs.google.com/forms/d/e/1FAIpQLSeikvgR26LeVB6QU0quxr7rBZbHZdFQaxpdaVUfQMeWZ-RUKw/viewform?usp=header) without a GitHub account. Describe the input, approximate row count, desired output and deadline. Please leave out customer records, logs and credentials.

For public questions, use the GitHub form. Share the current workflow, the output you need, your budget, and your deadline in the [CSV automation request form](https://github.com/k0rgg/csv-import-demo/issues/new?template=csv-automation.yml). The form is public. Use fictional examples and remove customer data and credentials.

## Related technical demos

- [Gumroad to Airtable replay](https://k0rgg.github.io/csv-import-demo/sales-sync.html) · Follow three fictional sales through a lost response and a refund. The local SQLite simulation makes no live Airtable writes.
- [Check CSV order corrections in DuckDB](https://k0rgg.github.io/csv-import-demo/duckdb-orders.html)
- [PostgreSQL CSV import checks](https://k0rgg.github.io/csv-import-demo/postgresql-csv.html)
- [Self-hosted n8n diagnostics](https://k0rgg.github.io/csv-import-demo/n8n-diagnostics-en.html)
- [Zapier, Make, and n8n usage calculator](https://k0rgg.github.io/csv-import-demo/automation-cost-en.html)
- [Automation change brief](https://k0rgg.github.io/csv-import-demo/automation-brief-en.html)
- [Scoped technical quote request](https://github.com/k0rgg/csv-import-demo/issues/new?template=technical-quote.yml)

## GitHub Pages

Publish this directory as the root of a GitHub repository using Pages and **Deploy from a branch**. The page uses relative links so it also works at a project URL under `github.io`.
