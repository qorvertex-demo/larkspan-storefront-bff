import type { CatalogProduct } from './catalog.js';
import type { OrderView } from './orders.js';

/** The GraphQL shapes in storefront.graphql. */
export interface Money {
  cents: number;
  currency: string;
}

export interface Product {
  sku: string;
  name: string;
  category: string;
  price: Money;
}

export interface Order {
  orderNumber: string;
  status: OrderView['status'];
  placedAt: string;
  total: Money;
  lines: Array<{ sku: string; productName: string; quantity: number; unitPrice: Money }>;
}

export function toProduct(p: CatalogProduct): Product {
  return {
    sku: p.sku,
    name: p.name,
    category: p.category,
    price: { cents: p.priceCents, currency: p.currency || 'USD' },
  };
}

export function toOrder(o: OrderView): Order {
  return {
    orderNumber: o.orderNumber,
    status: o.status,
    placedAt: o.placedAt,
    total: { cents: o.totalCents, currency: o.currency },
    lines: o.lines.map((l) => ({
      sku: l.sku,
      productName: l.productName,
      quantity: l.quantity,
      unitPrice: { cents: l.unitPriceCents, currency: o.currency },
    })),
  };
}

/** The connection cursor is catalog-service's page token, opaque to the browser. */
export function encodeCursor(pageToken: string): string | null {
  return pageToken ? Buffer.from(pageToken, 'utf8').toString('base64url') : null;
}

export function decodeCursor(cursor: string | null | undefined): string {
  return cursor ? Buffer.from(cursor, 'base64url').toString('utf8') : '';
}

/** The page size the storefront may ask for; anything else is clamped. */
export function pageSize(first: number | null | undefined): number {
  return Math.min(Math.max(first ?? 20, 1), 100);
}

/** An order line as the client sent it, checked before it reaches order-service. */
export function validateLines(lines: Array<{ sku: string; quantity: number }>): Array<{ field: string; message: string }> {
  const errors: Array<{ field: string; message: string }> = [];
  if (lines.length === 0) errors.push({ field: 'lines', message: 'Add at least one product.' });
  lines.forEach((l, i) => {
    if (!Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > 20) {
      errors.push({ field: `lines.${i}.quantity`, message: 'Order between 1 and 20 of each product.' });
    }
  });
  return errors;
}
