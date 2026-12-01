import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeCursor, encodeCursor, pageSize, toOrder, toProduct, validateLines } from '../src/mapping.ts';

test('a catalogue product becomes the GraphQL product, price as money', () => {
  assert.deepEqual(
    toProduct({ sku: 'TNT-2P-GRN', name: 'Two-person tent', category: 'tents', priceCents: 12990, currency: 'USD', active: true }),
    { sku: 'TNT-2P-GRN', name: 'Two-person tent', category: 'tents', price: { cents: 12990, currency: 'USD' } }
  );
});

test("an order keeps order-service's numbers, and each line its own price", () => {
  const o = toOrder({
    orderNumber: '100077', customerRef: 'C-000042', status: 'PAID', totalCents: 17890, currency: 'USD',
    placedAt: '2026-03-01T09:00:00Z',
    lines: [{ lineNo: 1, sku: 'TNT-2P-GRN', productName: 'Two-person tent', quantity: 1, unitPriceCents: 12990 }],
  });
  assert.equal(o.status, 'PAID');
  assert.deepEqual(o.total, { cents: 17890, currency: 'USD' });
  assert.deepEqual(o.lines[0].unitPrice, { cents: 12990, currency: 'USD' });
});

test('the cursor round-trips the page token, and the last page has none', () => {
  assert.equal(decodeCursor(encodeCursor('page-2')), 'page-2');
  assert.equal(encodeCursor(''), null);
  assert.equal(decodeCursor(null), '');
});

test('page size is clamped', () => {
  assert.equal(pageSize(undefined), 20);
  assert.equal(pageSize(0), 1);
  assert.equal(pageSize(500), 100);
});

test('order lines are checked before order-service sees them', () => {
  assert.deepEqual(validateLines([]), [{ field: 'lines', message: 'Add at least one product.' }]);
  assert.equal(validateLines([{ sku: 'A', quantity: 21 }])[0].field, 'lines.0.quantity');
  assert.deepEqual(validateLines([{ sku: 'A', quantity: 2 }]), []);
});
