import { randomUUID } from "node:crypto";
import express, { type NextFunction, type Request, type Response } from "express";
import type {
  ApiEnvelope,
  CreateOrderRequest,
  Customer,
  DashboardMetrics,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ServiceHealth,
  UpdateOrderStatusRequest
} from "@weifuwu/shared";

const app = express();
const port = Number(process.env.PORT ?? 4103);
const service = "order-service";
const catalogServiceUrl = stripTrailingSlash(
  process.env.CATALOG_SERVICE_URL ?? "http://localhost:4101"
);
const customerServiceUrl = stripTrailingSlash(
  process.env.CUSTOMER_SERVICE_URL ?? "http://localhost:4102"
);

let orders: Order[] = [
  {
    id: "o-3001",
    orderNo: "SO202606100001",
    customerId: "c-2001",
    customerName: "林若溪",
    items: [
      {
        productId: "p-1001",
        sku: "WF-TEA-001",
        name: "山野冷萃茶礼盒",
        quantity: 3,
        unitPrice: { amount: 16800, currency: "CNY" },
        subtotal: { amount: 50400, currency: "CNY" }
      },
      {
        productId: "p-1003",
        sku: "WF-LAMP-006",
        name: "智能护眼台灯 Pro",
        quantity: 1,
        unitPrice: { amount: 45900, currency: "CNY" },
        subtotal: { amount: 45900, currency: "CNY" }
      }
    ],
    status: "paid",
    paymentMethod: "wechat",
    total: { amount: 96300, currency: "CNY" },
    shippingAddress: "上海市徐汇区漕溪北路 88 号",
    placedAt: "2026-06-10T09:46:00+08:00",
    updatedAt: "2026-06-10T09:48:00+08:00"
  },
  {
    id: "o-3002",
    orderNo: "SO202606100002",
    customerId: "c-2002",
    customerName: "周启明",
    items: [
      {
        productId: "p-1002",
        sku: "WF-BAG-018",
        name: "通勤轻量双肩包",
        quantity: 8,
        unitPrice: { amount: 32900, currency: "CNY" },
        subtotal: { amount: 263200, currency: "CNY" }
      }
    ],
    status: "picking",
    paymentMethod: "bank_transfer",
    total: { amount: 263200, currency: "CNY" },
    shippingAddress: "广州市天河区珠江新城华夏路 16 号",
    placedAt: "2026-06-10T10:15:00+08:00",
    updatedAt: "2026-06-10T10:38:00+08:00"
  },
  {
    id: "o-3003",
    orderNo: "SO202606090016",
    customerId: "c-2003",
    customerName: "陈思远",
    items: [
      {
        productId: "p-1005",
        sku: "WF-SHOE-212",
        name: "城市漫步休闲鞋",
        quantity: 1,
        unitPrice: { amount: 39900, currency: "CNY" },
        subtotal: { amount: 39900, currency: "CNY" }
      },
      {
        productId: "p-1006",
        sku: "WF-MUG-077",
        name: "陶瓷随行保温杯",
        quantity: 2,
        unitPrice: { amount: 12900, currency: "CNY" },
        subtotal: { amount: 25800, currency: "CNY" }
      }
    ],
    status: "shipped",
    paymentMethod: "alipay",
    total: { amount: 65700, currency: "CNY" },
    shippingAddress: "杭州市西湖区文三路 478 号",
    placedAt: "2026-06-09T19:22:00+08:00",
    updatedAt: "2026-06-10T08:05:00+08:00"
  },
  {
    id: "o-3004",
    orderNo: "SO202606090011",
    customerId: "c-2004",
    customerName: "王嘉禾",
    items: [
      {
        productId: "p-1001",
        sku: "WF-TEA-001",
        name: "山野冷萃茶礼盒",
        quantity: 1,
        unitPrice: { amount: 16800, currency: "CNY" },
        subtotal: { amount: 16800, currency: "CNY" }
      }
    ],
    status: "completed",
    paymentMethod: "card",
    total: { amount: 16800, currency: "CNY" },
    shippingAddress: "成都市锦江区东大街 99 号",
    placedAt: "2026-06-09T11:20:00+08:00",
    updatedAt: "2026-06-09T18:04:00+08:00"
  },
  {
    id: "o-3005",
    orderNo: "SO202606080025",
    customerId: "c-2005",
    customerName: "赵明轩",
    items: [
      {
        productId: "p-1003",
        sku: "WF-LAMP-006",
        name: "智能护眼台灯 Pro",
        quantity: 1,
        unitPrice: { amount: 45900, currency: "CNY" },
        subtotal: { amount: 45900, currency: "CNY" }
      }
    ],
    status: "pending_payment",
    paymentMethod: "wechat",
    total: { amount: 45900, currency: "CNY" },
    shippingAddress: "北京市朝阳区望京街 10 号",
    placedAt: "2026-06-08T21:18:00+08:00",
    updatedAt: "2026-06-08T21:18:00+08:00"
  }
];

const orderStatuses: OrderStatus[] = [
  "pending_payment",
  "paid",
  "picking",
  "shipped",
  "completed",
  "cancelled"
];

class ServiceError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown
  ) {
    super(message);
  }
}

app.use(express.json());

function traceId(req: Request): string {
  return req.header("x-trace-id") ?? `trace_${randomUUID()}`;
}

function sendData<T>(req: Request, res: Response, data: T, status = 200): void {
  res.status(status).json({ data, traceId: traceId(req) } satisfies ApiEnvelope<T>);
}

function sendError(
  req: Request,
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown
): void {
  res.status(status).json({
    error: { code, message, details },
    traceId: traceId(req)
  });
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/$/, "");
}

async function unwrap<T>(response: globalThis.Response): Promise<T> {
  const payload = (await response.json().catch(() => undefined)) as
    | ApiEnvelope<T>
    | { error?: { message?: string; details?: unknown } }
    | undefined;

  if (!payload || typeof payload !== "object") {
    throw new ServiceError(502, "UPSTREAM_INVALID_RESPONSE", "上游服务响应无效");
  }

  if (!response.ok) {
    const message =
      "error" in payload && payload.error?.message
        ? payload.error.message
        : `上游服务请求失败：${response.status}`;
    throw new ServiceError(response.status, "UPSTREAM_ERROR", message, payload);
  }

  return (payload as ApiEnvelope<T>).data;
}

async function getCustomer(customerId: string, trace: string): Promise<Customer> {
  const response = await fetch(`${customerServiceUrl}/customers/${customerId}`, {
    headers: { "x-trace-id": trace }
  });
  return unwrap<Customer>(response);
}

async function getProduct(productId: string, trace: string): Promise<Product> {
  const response = await fetch(`${catalogServiceUrl}/products/${productId}`, {
    headers: { "x-trace-id": trace }
  });
  return unwrap<Product>(response);
}

async function reserveStock(
  orderId: string,
  productId: string,
  quantity: number,
  trace: string
): Promise<void> {
  const response = await fetch(`${catalogServiceUrl}/products/${productId}/reservations`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-trace-id": trace
    },
    body: JSON.stringify({ orderId, quantity })
  });
  await unwrap<unknown>(response);
}

async function releaseStock(
  productId: string,
  quantity: number,
  trace: string
): Promise<void> {
  await fetch(`${catalogServiceUrl}/products/${productId}/releases`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-trace-id": trace
    },
    body: JSON.stringify({ quantity })
  });
}

function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && orderStatuses.includes(value as OrderStatus);
}

function buildOrderNo(): string {
  const today = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const serial = `${orders.length + 1}`.padStart(4, "0");
  return `SO${today}${serial}`;
}

function calculateMetrics(lowStockProducts: number): DashboardMetrics {
  const today = "2026-06-10";
  const todayOrders = orders.filter((order) => order.placedAt.slice(0, 10) === today);
  const revenue = todayOrders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.total.amount, 0);
  const validOrders = orders.filter((order) => order.status !== "cancelled");
  const totalRevenue = validOrders.reduce((sum, order) => sum + order.total.amount, 0);

  return {
    revenueToday: { amount: revenue, currency: "CNY" },
    ordersToday: todayOrders.length,
    pendingShipments: orders.filter((order) => ["paid", "picking"].includes(order.status))
      .length,
    lowStockProducts,
    conversionRate: 0.087,
    averageOrderValue: {
      amount: validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0,
      currency: "CNY"
    }
  };
}

app.get("/health", (req, res) => {
  sendData<ServiceHealth>(req, res, {
    service,
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.get("/orders", (req, res) => {
  const status = String(req.query.status ?? "").trim();
  const customerId = String(req.query.customerId ?? "").trim();
  const keyword = String(req.query.keyword ?? "").trim().toLowerCase();

  const filtered = orders.filter((order) => {
    const matchesStatus = status.length === 0 || order.status === status;
    const matchesCustomer = customerId.length === 0 || order.customerId === customerId;
    const matchesKeyword =
      keyword.length === 0 ||
      order.orderNo.toLowerCase().includes(keyword) ||
      order.customerName.toLowerCase().includes(keyword);
    return matchesStatus && matchesCustomer && matchesKeyword;
  });

  sendData(req, res, filtered);
});

app.get("/orders/:id", (req, res) => {
  const order = orders.find((item) => item.id === req.params.id || item.orderNo === req.params.id);
  if (!order) {
    sendError(req, res, 404, "ORDER_NOT_FOUND", "订单不存在");
    return;
  }

  sendData(req, res, order);
});

app.post("/orders", async (req, res, next) => {
  const trace = traceId(req);
  const payload = req.body as Partial<CreateOrderRequest>;

  try {
    if (!payload.customerId || !Array.isArray(payload.items) || payload.items.length === 0) {
      throw new ServiceError(400, "INVALID_ORDER", "订单需要客户和至少一个商品");
    }

    if (
      payload.paymentMethod !== "wechat" &&
      payload.paymentMethod !== "alipay" &&
      payload.paymentMethod !== "card" &&
      payload.paymentMethod !== "bank_transfer"
    ) {
      throw new ServiceError(400, "INVALID_PAYMENT_METHOD", "支付方式无效");
    }

    const normalizedItems = payload.items.map((item) => ({
      productId: String(item.productId ?? "").trim(),
      quantity: Number(item.quantity ?? 0)
    }));

    if (
      normalizedItems.some(
        (item) =>
          item.productId.length === 0 || !Number.isInteger(item.quantity) || item.quantity <= 0
      )
    ) {
      throw new ServiceError(400, "INVALID_ORDER_ITEM", "订单商品和数量无效");
    }

    const customer = await getCustomer(payload.customerId, trace);
    const productById = new Map<string, Product>();
    for (const item of normalizedItems) {
      if (!productById.has(item.productId)) {
        productById.set(item.productId, await getProduct(item.productId, trace));
      }
    }

    const orderId = `o-${Date.now()}`;
    const reserved: Array<{ productId: string; quantity: number }> = [];

    try {
      for (const item of normalizedItems) {
        await reserveStock(orderId, item.productId, item.quantity, trace);
        reserved.push(item);
      }
    } catch (error) {
      await Promise.all(
        reserved.map((item) => releaseStock(item.productId, item.quantity, trace))
      );
      throw error;
    }

    const items: OrderItem[] = normalizedItems.map((item) => {
      const product = productById.get(item.productId);
      if (!product) {
        throw new ServiceError(404, "PRODUCT_NOT_FOUND", "商品不存在");
      }

      return {
        productId: product.id,
        sku: product.sku,
        name: product.name,
        quantity: item.quantity,
        unitPrice: product.price,
        subtotal: {
          amount: product.price.amount * item.quantity,
          currency: "CNY"
        }
      };
    });

    const now = new Date().toISOString();
    const order: Order = {
      id: orderId,
      orderNo: buildOrderNo(),
      customerId: customer.id,
      customerName: customer.name,
      items,
      status: "paid",
      paymentMethod: payload.paymentMethod,
      total: {
        amount: items.reduce((sum, item) => sum + item.subtotal.amount, 0),
        currency: "CNY"
      },
      shippingAddress: payload.shippingAddress?.trim() || customer.address,
      placedAt: now,
      updatedAt: now
    };

    orders = [order, ...orders];
    sendData(req, res, order, 201);
  } catch (error) {
    next(error);
  }
});

app.patch("/orders/:id/status", (req, res) => {
  const payload = req.body as Partial<UpdateOrderStatusRequest>;
  if (!isOrderStatus(payload.status)) {
    sendError(req, res, 400, "INVALID_ORDER_STATUS", "订单状态无效");
    return;
  }

  const order = orders.find((item) => item.id === req.params.id || item.orderNo === req.params.id);
  if (!order) {
    sendError(req, res, 404, "ORDER_NOT_FOUND", "订单不存在");
    return;
  }

  const updated = { ...order, status: payload.status, updatedAt: new Date().toISOString() };
  orders = orders.map((item) => (item.id === updated.id ? updated : item));
  sendData(req, res, updated);
});

app.get("/dashboard/metrics", async (req, res, next) => {
  try {
    const response = await fetch(`${catalogServiceUrl}/products/low-stock`, {
      headers: { "x-trace-id": traceId(req) }
    });
    const lowStockProducts = await unwrap<Product[]>(response);
    sendData(req, res, calculateMetrics(lowStockProducts.length));
  } catch (error) {
    next(error);
  }
});

app.use((error: Error, req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof ServiceError) {
    sendError(req, res, error.status, error.code, error.message, error.details);
    return;
  }

  sendError(req, res, 500, "ORDER_INTERNAL_ERROR", error.message);
});

app.listen(port, () => {
  console.log(`[${service}] listening on http://localhost:${port}`);
});
