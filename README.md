# Bakery prep-list import

An independent Python and SQLite example that turns a fictional order export into packing quantities for one pickup date. The static page replays results captured from the importer. The download links provide the sample CSV and the Python source.

## Run the importer

```sh
python3 import_orders.py sample-orders.csv --db prep.sqlite --day 2026-12-12
```

The first run adds five unique lines and skips one identical repeat. The prep list has five lemon tarts and two seeded loaves. Running the same command again adds zero lines. A changed line under a stored order ID and line ID stops the batch and rolls back new rows in that batch.

## GitHub Pages

Publish this directory as the root of a GitHub repository using Pages and **Deploy from a branch**. The page uses relative links so it also works at a project URL under `github.io`.
