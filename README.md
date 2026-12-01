> **Part of the [QorVertex live demo](https://qorvertex.com).** A small sample application that shows one part of Larkspan Outfitters, a fictional retailer whose repositories span two generations of technology, coupled through shared databases, message queues and API contracts. It is intentionally minimal and not production code.

# storefront-bff

> **Larkspan Outfitters is a fictional company.** This repository is sample code
> written for the QorVertex demo; the business, its people and its data are invented.

The storefront's backend: a **GraphQL** API (Apollo Server on Express,
TypeScript) that `storefront-web` talks to. It owns no data. Products come from
`catalog-service` over **gRPC**; orders go to and come from `order-service` over
REST.

| | |
|---|---|
| exposes | GraphQL `/graphql`, schema-first from `contracts/graphql/storefront.graphql` |
| calls | `catalog-service` `CatalogService.GetProduct`, `ListProducts`, `GetStock` (gRPC, built from `contracts/proto` at start-up) |
| calls | `order-service` `POST /api/orders`, `GET /api/orders/{orderNumber}`, `GET /api/orders?customerRef=`, `POST /api/orders/{orderNumber}/cancel` |

The gateway in front authenticates the customer and forwards their ERP customer
number as `X-Customer-Ref`; the BFF never sees a password.

## Build and test

The schema and the proto come from `../larkspan-contracts`, so check both out side by side.

```sh
npm install
npm test        # mapping, resolvers, and the resolvers against the real schema
npm run build
```

Not run against catalog-service or order-service for the demo.

## License

MIT
