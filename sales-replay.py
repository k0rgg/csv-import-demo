"""Check the sale mapping and replay behavior with synthetic records and SQLite."""

from datetime import datetime, timezone
import json
import re
import sqlite3


FIELDS = ('Gumroad Sale ID', 'Buyer Email', 'Sale UTC', 'API Price', 'Currency', 'Product ID', 'Refunded')


def record(sale):
    created = datetime.fromisoformat(sale['created_at'].replace('Z', '+00:00'))
    if created.utcoffset() is None:
        raise ValueError('Sale timestamp must include a time zone')
    if not sale['id'] or not sale['product_id']:
        raise ValueError('Sale and product IDs are required')
    if type(sale['price']) is not int or not re.fullmatch('[A-Za-z]{3}', sale['currency']):
        raise ValueError('Keep the numeric API price paired with its currency')
    return dict(zip(FIELDS, (
        sale['id'], sale['email'], created.astimezone(timezone.utc).isoformat().replace('+00:00', 'Z'),
        sale['price'], sale['currency'].upper(), sale['product_id'], sale['refunded'],
    )))


def request_for(page):
    # This is the proposed Airtable PATCH body. The demo sends no requests.
    return {'performUpsert': {'fieldsToMergeOn': [FIELDS[0]]},
            'records': [{'fields': record(sale)} for sale in page]}


def write_to_mock(target, body):
    assert body['performUpsert']['fieldsToMergeOn'] == ['Gumroad Sale ID']
    with target:
        target.executemany('''
            INSERT INTO sales VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(sale_id) DO UPDATE SET email=excluded.email, sold_at=excluded.sold_at,
              api_price=excluded.api_price, currency=excluded.currency, product_id=excluded.product_id,
              refunded=excluded.refunded
        ''', [tuple(entry['fields'][field] for field in FIELDS) for entry in body['records']])


def fixture(sale_id, email, created_at, price, currency, product_id, refunded=False):
    return dict(id=sale_id, email=email, created_at=created_at, price=price,
                currency=currency, product_id=product_id, refunded=refunded)


def main():
    first = fixture('sale-test-01', 'repeat-buyer@example.test', '2026-12-10T23:15:00-08:00', 1600, 'usd', 'p-planner')
    second = fixture('sale-test-02', 'repeat-buyer@example.test', '2026-12-11T01:00:00Z', 2400, 'jpy', 'p-grid')
    third = fixture('sale-test-03', 'another-buyer@example.test', '2026-12-10T15:25:00Z', 1400, 'eur', 'p-planner')
    pages = {None: {'sales': [first, second], 'next_page_key': 'next-fixture'},
             'next-fixture': {'sales': [third]}}
    trace = []
    with sqlite3.connect(':memory:') as db:
        db.execute('''CREATE TABLE sales(sale_id TEXT PRIMARY KEY, email TEXT, sold_at TEXT,
                      api_price INTEGER, currency TEXT, product_id TEXT, refunded INTEGER)''')

        def count():
            return db.execute('SELECT count(*) FROM sales').fetchone()[0]

        write_to_mock(db, request_for(pages[None]['sales']))
        assert count() == 2
        trace.append(('First page written. Response lost before the cursor was saved.', count()))
        cursor = None
        while True:
            page = pages[cursor]
            write_to_mock(db, request_for(page['sales']))
            cursor = page.get('next_page_key')
            if cursor is None:
                break
        assert count() == 3
        trace.append(('First page retried, then the second page loaded.', count()))
        write_to_mock(db, request_for([dict(first, refunded=True)]))
        assert count() == 3
        assert db.execute('SELECT count(*) FROM sales WHERE email=?', (first['email'],)).fetchone() == (2,)
        assert db.execute('SELECT refunded, sold_at FROM sales WHERE sale_id=?', (first['id'],)).fetchone() == (1, '2026-12-11T07:15:00Z')
        assert db.execute('SELECT api_price, currency FROM sales WHERE sale_id=?', (second['id'],)).fetchone() == (2400, 'JPY')
        trace.append(('A later snapshot marks the first sale refunded.', count()))
        rows = db.execute('SELECT sale_id, api_price, currency, product_id, refunded FROM sales ORDER BY sale_id').fetchall()

    print(json.dumps({'test': 'two pages, retry after lost response, refund update', 'trace': trace, 'rows': rows, 'sample_request': request_for([first])}))


if __name__ == '__main__':
    main()
