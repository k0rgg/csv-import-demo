"""Import bakery order lines and report confirmed prep quantities for a pickup date."""

import argparse
import csv
from datetime import date
import json
from pathlib import Path
import re
import sqlite3


COLUMNS = ("order_id", "line_id", "pickup_date", "sku", "quantity", "status")
IDENTIFIER = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,47}")
STATUSES = {"confirmed", "cancelled"}


def iso_date(raw):
    value = date.fromisoformat(raw).isoformat()
    if raw != value:
        raise ValueError("use YYYY-MM-DD for the pickup date")
    return value


def read_export(path):
    rows = {}
    repeats = 0
    with path.open(newline="", encoding="utf-8-sig") as source:
        reader = csv.reader(source, strict=True)
        if tuple(next(reader, ())) != COLUMNS:
            raise ValueError(f"expected columns {', '.join(COLUMNS)}")
        for raw in reader:
            number = reader.line_num
            if not raw:
                continue
            if len(raw) != len(COLUMNS):
                raise ValueError(f"row {number}: expected {len(COLUMNS)} columns")
            order_id, line_id, pickup, sku, quantity, status = [cell.strip() for cell in raw]
            key = order_id, line_id
            if not all(IDENTIFIER.fullmatch(value) for value in (*key, sku)):
                raise ValueError(f"row {number}: invalid order ID, line ID or SKU")
            try:
                pickup = iso_date(pickup)
            except ValueError as error:
                raise ValueError(f"row {number}: invalid pickup date") from error
            if not re.fullmatch(r"[0-9]{1,5}", quantity) or int(quantity) == 0:
                raise ValueError(f"row {number}: quantity must be 1–99999")
            if status not in STATUSES:
                raise ValueError(f"row {number}: expected confirmed or cancelled status")
            details = pickup, sku, int(quantity), status
            if key in rows:
                if rows[key] != details:
                    raise ValueError(f"row {number}: conflicting values for {'/'.join(key)}")
                repeats += 1
                continue
            rows[key] = details
    if not rows:
        raise ValueError("no order lines in the export")
    return rows, repeats


def import_and_report(db, orders, file_repeats, pickup):
    connection = sqlite3.connect(db, timeout=10)
    added = 0
    skipped = file_repeats
    try:
        with connection:
            connection.execute("BEGIN IMMEDIATE")
            connection.execute("""
                CREATE TABLE IF NOT EXISTS orders (
                    order_id TEXT NOT NULL,
                    line_id TEXT NOT NULL,
                    pickup_date TEXT NOT NULL,
                    sku TEXT NOT NULL,
                    quantity INTEGER NOT NULL,
                    status TEXT NOT NULL,
                    PRIMARY KEY (order_id, line_id)
                )
            """)
            connection.execute("""
                CREATE INDEX IF NOT EXISTS orders_pickup_status ON orders(pickup_date, status)
            """)
            for key, details in orders.items():
                existing = connection.execute("""
                    SELECT pickup_date, sku, quantity, status FROM orders
                    WHERE order_id = ? AND line_id = ?
                """, key).fetchone()
                if existing is None:
                    connection.execute("INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?)", (*key, *details))
                    added += 1
                elif existing == details:
                    skipped += 1
                else:
                    raise ValueError(f"stored line {'/'.join(key)} differs; review the order change")
            totals = dict(connection.execute("""
                SELECT sku, SUM(quantity) FROM orders
                WHERE pickup_date = ? AND status = 'confirmed'
                GROUP BY sku ORDER BY sku
            """, (pickup,)))
    finally:
        connection.close()
    return {"pickup_date": pickup, "added_lines": added, "skipped_repeats": skipped, "prep_units": totals}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv", type=Path, help="Order export")
    parser.add_argument("--db", type=Path, required=True, help="Local SQLite file")
    parser.add_argument("--day", required=True, help="Pickup date in YYYY-MM-DD")
    args = parser.parse_args()
    try:
        pickup = iso_date(args.day)
        orders, repeats = read_export(args.csv)
        report = import_and_report(args.db, orders, repeats, pickup)
    except (ValueError, OSError, UnicodeError, csv.Error, sqlite3.Error) as error:
        parser.exit(2, f"Import stopped: {error}\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
