import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolvers, type Context } from '../src/resolvers.ts';
import type { OrderView } from '../src/orders.ts';

const ORDER: OrderView = {
  orderNumber: '100077', customerRef: 'C-000042', status: 'PLACED', totalCents: 12990, currency: 'USD',
  placedAt: '2026-03-01T09:00:00Z', lines: [],
};

function ctx(customerRef: string | null, overrides: Partial<Record<string, unknown>> = {}): Context {
  return {
    customerRef,
    catalog: {} as Context['catalog'],
    orders: {
      get: async () => ORDER,
      cancel: async () => true,
      ...overrides,
    } as unknown as Context['orders'],
  };
}

test("another customer's order reads as not found", async () => {
  assert.equal(await resolvers.Query.order({}, { orderNumber: '100077' }, ctx('C-000099')), null);
  assert.equal((await resolvers.Query.order({}, { orderNumber: '100077' }, ctx('C-000042')))?.orderNumber, '100077');
});

test('orders need a signed-in customer', async () => {
  await assert.rejects(() => resolvers.Query.myOrders({}, {}, ctx(null)), /Sign in/);
});

test('invalid lines are returned as user errors and never sent', async () => {
  let sent = false;
  const res = await resolvers.Mutation.placeOrder(
    {}, { input: { lines: [] } }, ctx('C-000042', { place: async () => { sent = true; return ORDER; } })
  );
  assert.equal(res.order, null);
  assert.equal(res.errors.length, 1);
  assert.equal(sent, false);
});

test('a paid order cannot be cancelled', async () => {
  await assert.rejects(
    () => resolvers.Mutation.cancelOrder({}, { orderNumber: '100077' }, ctx('C-000042', { cancel: async () => false })),
    /can no longer be cancelled/
  );
});
