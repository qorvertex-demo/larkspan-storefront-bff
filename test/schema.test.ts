import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ApolloServer } from '@apollo/server';
import { config } from '../src/config.ts';
import { resolvers, type Context } from '../src/resolvers.ts';

// Apollo refuses a resolver for a field the schema does not have, so building
// the server against the contracts repository's file is the check that the
// two have not drifted. Needs ../larkspan-contracts checked out beside this repository.
test('every resolver names a field in storefront.graphql', { skip: !existsSync(config.schemaPath) }, async () => {
  const server = new ApolloServer<Context>({ typeDefs: readFileSync(config.schemaPath, 'utf8'), resolvers });
  await server.start();
  const res = await server.executeOperation(
    { query: '{ product(sku: "X") { sku } }' },
    {
      contextValue: {
        customerRef: null,
        catalog: { getProduct: async () => null } as unknown as Context['catalog'],
        orders: {} as Context['orders'],
      },
    }
  );
  assert.equal(res.body.kind, 'single');
  if (res.body.kind === 'single') {
    assert.equal(res.body.singleResult.errors, undefined);
    assert.deepEqual({ ...res.body.singleResult.data }, { product: null });
  }
  await server.stop();
});
