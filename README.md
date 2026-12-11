# Bakery prep-list import

An independent Python and SQLite example that turns a fictional order export into packing quantities for one pickup date. The static page replays results captured from the importer. The download links provide the sample CSV and the Python source.

## Run the importer

```sh
python3 import_orders.py sample-orders.csv --db prep.sqlite --day 2026-12-12
```

The first run adds five unique lines and skips one identical repeat. The prep list has five lemon tarts and two seeded loaves. Running the same command again adds zero lines. A changed line under a stored order ID and line ID stops the batch and rolls back new rows in that batch.

## Request a quote

I can adapt this approach to one order export and one report. [Request a private estimate](https://docs.google.com/forms/d/e/1FAIpQLSeikvgR26LeVB6QU0quxr7rBZbHZdFQaxpdaVUfQMeWZ-RUKw/viewform?usp=header) without a GitHub account. Please leave out real customer data, logs and credentials.

For public questions, use the GitHub form. Share the current workflow, the output you need, your budget, and your deadline in the [CSV automation request form](https://github.com/k0rgg/csv-import-demo/issues/new?template=csv-automation.yml). The form is public. Use fictional examples and remove customer data and credentials.

## Related technical demos

- [Gumroad to Airtable replay](https://k0rgg.github.io/csv-import-demo/sales-sync.html)
- [Check CSV order corrections in DuckDB](https://k0rgg.github.io/csv-import-demo/duckdb-orders.html)

- [PostgreSQL CSV import checks](https://k0rgg.github.io/csv-import-demo/postgresql-csv.html)
- [Self-hosted n8n diagnostics](https://k0rgg.github.io/csv-import-demo/n8n-diagnostics-en.html)
- [Zapier, Make, and n8n usage calculator](https://k0rgg.github.io/csv-import-demo/automation-cost-en.html)
- [Automation change brief](https://k0rgg.github.io/csv-import-demo/automation-brief-en.html)
- [Scoped technical quote request](https://github.com/k0rgg/csv-import-demo/issues/new?template=technical-quote.yml)

## GitHub Pages

Publish this directory as the root of a GitHub repository using Pages and **Deploy from a branch**. The page uses relative links so it also works at a project URL under `github.io`.
