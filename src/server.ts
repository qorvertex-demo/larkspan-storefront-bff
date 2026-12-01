import { readFileSync } from 'node:fs';
import express from 'express';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { CatalogClient } from './catalog.js';
import { config } from './config.js';
import { OrdersClient } from './orders.js';
import { resolvers, type Context } from './resolvers.js';

// Schema-first: the schema is the contracts repository's file, never a copy.
const typeDefs = readFileSync(config.schemaPath, 'utf8');

const catalog = new CatalogClient();
const orders = new OrdersClient();

const server = new ApolloServer<Context>({ typeDefs, resolvers });
await server.start();

const app = express();
app.get('/healthz', (_req, res) => res.json({ ok: true }));
app.use(
  '/graphql',
  express.json({ limit: '100kb' }),
  expressMiddleware(server, {
    // The gateway authenticates the customer and forwards their ERP number.
    context: async ({ req }) => ({
      customerRef: (req.headers['x-customer-ref'] as string | undefined) ?? null,
      catalog,
      orders,
    }),
  })
);

app.listen(config.port, () => console.log(`storefront-bff on :${config.port}/graphql`));
