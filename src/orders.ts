import axios, { AxiosError, type AxiosInstance } from 'axios';
import { config } from './config.js';

/** order-service's OrderView, as its REST API returns it. */
export interface OrderView {
  orderNumber: string;
  customerRef: string;
  status: 'PLACED' | 'PAID' | 'SHIPPED' | 'CANCELLED';
  totalCents: number;
  currency: string;
  placedAt: string;
  lines: Array<{ lineNo: number; sku: string; productName: string; quantity: number; unitPriceCents: number }>;
}

export class OrderRefused extends Error {
  constructor(message: string, readonly field: string | null = null) {
    super(message);
  }
}

/** order-service's REST API. Every order the storefront takes goes through it. */
export class OrdersClient {
  private readonly http: AxiosInstance;

  constructor(baseURL = config.orderServiceUrl) {
    this.http = axios.create({ baseURL, timeout: 5000 });
  }

  async place(customerRef: string, lines: Array<{ sku: string; quantity: number }>): Promise<OrderView> {
    try {
      const res = await this.http.post<OrderView>('/api/orders', { customerRef, channel: 'web', lines });
      return res.data;
    } catch (e) {
      const err = e as AxiosError<{ message?: string; field?: string }>;
      if (err.response && err.response.status >= 400 && err.response.status < 500) {
        throw new OrderRefused(err.response.data?.message ?? 'The order was refused.', err.response.data?.field ?? null);
      }
      throw e;
    }
  }

  async get(orderNumber: string): Promise<OrderView | null> {
    try {
      const res = await this.http.get<OrderView>(`/api/orders/${encodeURIComponent(orderNumber)}`);
      return res.data;
    } catch (e) {
      if ((e as AxiosError).response?.status === 404) return null;
      throw e;
    }
  }

  async recentFor(customerRef: string): Promise<OrderView[]> {
    const res = await this.http.get<OrderView[]>('/api/orders', { params: { customerRef } });
    return res.data;
  }

  /** False when the order can no longer be cancelled (paid or shipped). */
  async cancel(orderNumber: string): Promise<boolean> {
    try {
      await this.http.post(`/api/orders/${encodeURIComponent(orderNumber)}/cancel`);
      return true;
    } catch (e) {
      if ((e as AxiosError).response?.status === 409) return false;
      throw e;
    }
  }
}
