import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import { config } from './config.js';

export interface CatalogProduct {
  sku: string;
  name: string;
  category: string;
  priceCents: number;
  currency: string;
  active: boolean;
}

export interface ProductPage {
  products: CatalogProduct[];
  nextPageToken: string;
}

/**
 * catalog-service over gRPC. The client is built from catalog.proto at start-up
 * (proto-loader), not from generated stubs: the proto is the contract, and the
 * BFF follows it without a codegen step.
 */
export class CatalogClient {
  private readonly client: any;

  constructor(address = config.catalogAddress) {
    const definition = protoLoader.loadSync('larkspan/catalog/v1/catalog.proto', {
      includeDirs: [config.protoRoot],
      keepCase: false,
      longs: Number,
      defaults: true,
    });
    const proto = grpc.loadPackageDefinition(definition) as any;
    this.client = new proto.larkspan.catalog.v1.CatalogService(address, grpc.credentials.createInsecure());
  }

  getProduct(sku: string): Promise<CatalogProduct | null> {
    return new Promise((resolve, reject) => {
      this.client.getProduct({ sku }, { deadline: Date.now() + 2000 }, (err: grpc.ServiceError | null, res: CatalogProduct) => {
        if (err?.code === grpc.status.NOT_FOUND) return resolve(null);
        return err ? reject(err) : resolve(res);
      });
    });
  }

  listProducts(category: string, pageSize: number, pageToken: string): Promise<ProductPage> {
    return new Promise((resolve, reject) => {
      this.client.listProducts(
        { category, pageSize, pageToken },
        { deadline: Date.now() + 3000 },
        (err: grpc.ServiceError | null, res: ProductPage) => (err ? reject(err) : resolve(res))
      );
    });
  }

  getStock(sku: string): Promise<number> {
    return new Promise((resolve, reject) => {
      this.client.getStock({ sku }, { deadline: Date.now() + 2000 }, (err: grpc.ServiceError | null, res: { available: number }) =>
        err ? reject(err) : resolve(res.available)
      );
    });
  }
}
