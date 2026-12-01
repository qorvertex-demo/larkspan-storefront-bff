import path from 'node:path';

/** Where the contracts repository is checked out; the schema and the proto come from it. */
export const CONTRACTS_DIR = process.env.CONTRACTS_DIR ?? path.resolve(process.cwd(), '../larkspan-contracts');

export const config = {
  port: Number(process.env.PORT ?? 4000),
  catalogAddress: process.env.CATALOG_GRPC_ADDR ?? 'catalog-service:9090',
  orderServiceUrl: process.env.ORDER_SERVICE_URL ?? 'http://order-service:8080',
  schemaPath: path.join(CONTRACTS_DIR, 'graphql', 'storefront.graphql'),
  protoRoot: path.join(CONTRACTS_DIR, 'proto'),
};
