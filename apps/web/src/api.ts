import type {
  ApiEnvelope,
  CreateOrderRequest,
  Customer,
  DashboardMetrics,
  Order,
  OrderStatus,
  Product,
  UpdateOrderStatusRequest
} from "@weifuwu/shared";
import {
  customers as mockCustomers,
  dashboardMetrics,
  orders as mockOrders,
  products as mockProducts
} from "./mockData";

const API_BASE = "/api";
const USE_MOCKS = import.meta.env.VITE_USE_MOCKS !== "false";

let productsStore: Product[] = [...mockProducts];
let customersStore: Customer[] = [...mockCustomers];
let ordersStore: Order[] = [...mockOrders];

async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options?.headers
    },
    ...options
  });

  if (!response.ok) {
    throw new Error(`API ${path} failed with status ${response.status}`);
  }

  const payload = (await response.json()) as ApiEnvelope<T> | T;
  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as ApiEnvelope<T>).data;
  }

  return payload as T;
}

async function withFallback<T>(
  request: () => Promise<T>,
  fallback: () => T | Promise<T>
): Promise<T> {
  if (!USE_MOCKS) {
    return request();
  }

  try {
    return await request();
  } catch {
    await new Promise((resolve) => window.setTimeout(resolve, 220));
    return fallback();
  }
}

function centsTotal(items: Order["items"]): number {
  return items.reduce((sum, item) => sum + item.subtotal.amount, 0);
}

function buildOrder(request: CreateOrderRequest): Order {
  const customer = customersStore.find((item) => item.id === request.customerId);
  if (!customer) {
    throw new Error("请选择有效客户");
  }

  const items = request.items
    .filter((item) => item.quantity > 0)
    .map((item) => {
      const product = productsStore.find((entry) => entry.id === item.productId);
      if (!product) {
        throw new Error("请选择有效商品");
      }

      return {
        productId: product.id,
        sku: product.sku,
        name: product.name,
        quantity: item.quantity,
        unitPrice: product.price,
        subtotal: {
          amount: product.price.amount * item.quantity,
          currency: "CNY" as const
        }
      };
    });

  if (items.length === 0) {
    throw new Error("订单至少需要一个商品");
  }

  const now = new Date();
  const serial = `${ordersStore.length + 1}`.padStart(4, "0");
  const orderNo = `SO${now.toISOString().slice(0, 10).replace(/-/g, "")}${serial}`;

  return {
    id: `o-${Date.now()}`,
    orderNo,
    customerId: customer.id,
    customerName: customer.name,
    items,
    status: "paid",
    paymentMethod: request.paymentMethod,
    total: {
      amount: centsTotal(items),
      currency: "CNY"
    },
    shippingAddress: request.shippingAddress?.trim() || customer.address,
    placedAt: now.toISOString(),
    updatedAt: now.toISOString()
  };
}

export const api = {
  getDashboardMetrics: () =>
    withFallback(
      () => apiRequest<DashboardMetrics>("/dashboard/metrics"),
      () => ({
        ...dashboardMetrics,
        revenueToday: {
          amount: ordersStore
            .filter((order) => order.placedAt.slice(0, 10) === "2026-06-10")
            .reduce((sum, order) => sum + order.total.amount, 0),
          currency: "CNY" as const
        },
        pendingShipments: ordersStore.filter((order) =>
          ["paid", "picking"].includes(order.status)
        ).length,
        lowStockProducts: productsStore.filter((product) => product.stock <= 10)
          .length
      })
    ),

  listProducts: () =>
    withFallback(
      () => apiRequest<Product[]>("/products"),
      () => productsStore
    ),

  listCustomers: () =>
    withFallback(
      () => apiRequest<Customer[]>("/customers"),
      () => customersStore
    ),

  listOrders: () =>
    withFallback(
      () => apiRequest<Order[]>("/orders"),
      () => ordersStore
    ),

  createOrder: (payload: CreateOrderRequest) =>
    withFallback(
      () =>
        apiRequest<Order>("/orders", {
          method: "POST",
          body: JSON.stringify(payload)
        }),
      () => {
        const order = buildOrder(payload);
        ordersStore = [order, ...ordersStore];
        return order;
      }
    ),

  updateOrderStatus: (orderId: string, status: OrderStatus) =>
    withFallback(
      () =>
        apiRequest<Order>(`/orders/${orderId}/status`, {
          method: "PATCH",
          body: JSON.stringify({
            status
          } satisfies UpdateOrderStatusRequest)
        }),
      () => {
        const nextOrders = ordersStore.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status,
                updatedAt: new Date().toISOString()
              }
            : order
        );
        ordersStore = nextOrders;
        const updated = nextOrders.find((order) => order.id === orderId);
        if (!updated) {
          throw new Error("订单不存在");
        }
        return updated;
      }
    )
};
