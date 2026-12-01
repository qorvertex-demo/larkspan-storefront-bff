import { GraphQLError } from 'graphql';
import type { CatalogClient } from './catalog.js';
import { decodeCursor, encodeCursor, pageSize, toOrder, toProduct, validateLines, type Order } from './mapping.js';
import { OrderRefused, type OrdersClient } from './orders.js';

export interface Context {
  /** The signed-in customer's ERP number, set by the gateway after login. */
  customerRef: string | null;
  catalog: CatalogClient;
  orders: OrdersClient;
}

function signedIn(ctx: Context): string {
  if (!ctx.customerRef) {
    throw new GraphQLError('Sign in to see your orders.', { extensions: { code: 'UNAUTHENTICATED' } });
  }
  return ctx.customerRef;
}

/** Resolvers for storefront.graphql (contracts repository). */
export const resolvers = {
  Query: {
    product: async (_: unknown, args: { sku: string }, ctx: Context) => {
      const p = await ctx.catalog.getProduct(args.sku);
      return p ? toProduct(p) : null;
    },

    products: async (_: unknown, args: { category?: string; first?: number; after?: string }, ctx: Context) => {
      const page = await ctx.catalog.listProducts(args.category ?? '', pageSize(args.first), decodeCursor(args.after));
      return {
        nodes: page.products.map(toProduct),
        endCursor: encodeCursor(page.nextPageToken),
        hasNextPage: Boolean(page.nextPageToken),
      };
    },

    order: async (_: unknown, args: { orderNumber: string }, ctx: Context) => {
      const customer = signedIn(ctx);
      const o = await ctx.orders.get(args.orderNumber);
      // Someone else's order is answered exactly like one that does not exist.
      return o && o.customerRef === customer ? toOrder(o) : null;
    },

    myOrders: async (_: unknown, args: { first?: number }, ctx: Context) => {
      const all = await ctx.orders.recentFor(signedIn(ctx));
      return all.slice(0, Math.min(args.first ?? 10, 50)).map(toOrder);
    },
  },

  Mutation: {
    placeOrder: async (_: unknown, args: { input: { lines: Array<{ sku: string; quantity: number }> } }, ctx: Context) => {
      const customer = signedIn(ctx);
      const errors = validateLines(args.input.lines);
      if (errors.length) return { order: null, errors };
      try {
        return { order: toOrder(await ctx.orders.place(customer, args.input.lines)), errors: [] };
      } catch (e) {
        if (e instanceof OrderRefused) return { order: null, errors: [{ field: e.field, message: e.message }] };
        throw e;
      }
    },

    cancelOrder: async (_: unknown, args: { orderNumber: string }, ctx: Context) => {
      const customer = signedIn(ctx);
      const o = await ctx.orders.get(args.orderNumber);
      if (!o || o.customerRef !== customer) return null;
      if (!(await ctx.orders.cancel(args.orderNumber))) {
        throw new GraphQLError('This order has been paid and can no longer be cancelled.', {
          extensions: { code: 'ORDER_NOT_CANCELLABLE' },
        });
      }
      return toOrder({ ...o, status: 'CANCELLED' });
    },
  },

  Product: {
    inStock: async (p: { sku: string }, _: unknown, ctx: Context) => (await ctx.catalog.getStock(p.sku)) > 0,
  },

  OrderLine: {
    // The line carries the name it was sold under; the rest comes from the catalogue.
    product: async (line: Order['lines'][number], _: unknown, ctx: Context) => {
      const p = await ctx.catalog.getProduct(line.sku);
      return p
        ? toProduct(p)
        : { sku: line.sku, name: line.productName, category: '', price: line.unitPrice };
    },
  },
};
