import { randomUUID } from "node:crypto";
import express, { type NextFunction, type Request, type Response } from "express";
import type {
  ApiEnvelope,
  InventoryReservation,
  Product,
  ServiceHealth
} from "@weifuwu/shared";

const app = express();
const port = Number(process.env.PORT ?? 4101);
const service = "catalog-service";

let products: Product[] = [
  {
    id: "p-1001",
    sku: "WF-TEA-001",
    name: "山野冷萃茶礼盒",
    category: "食品饮品",
    price: { amount: 16800, currency: "CNY" },
    stock: 128,
    status: "active",
    imageUrl:
      "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=400&q=80",
    description: "适合企业福利和节日礼赠的冷萃茶组合。",
    updatedAt: "2026-06-10T08:30:00+08:00"
  },
  {
    id: "p-1002",
    sku: "WF-BAG-018",
    name: "通勤轻量双肩包",
    category: "箱包配饰",
    price: { amount: 32900, currency: "CNY" },
    stock: 22,
    status: "active",
    imageUrl:
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=400&q=80",
    description: "防泼水面料，支持 15 寸电脑仓。",
    updatedAt: "2026-06-09T16:10:00+08:00"
  },
  {
    id: "p-1003",
    sku: "WF-LAMP-006",
    name: "智能护眼台灯 Pro",
    category: "家居数码",
    price: { amount: 45900, currency: "CNY" },
    stock: 7,
    status: "active",
    imageUrl:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=400&q=80",
    description: "自动调光、定时休息提醒和远程控制。",
    updatedAt: "2026-06-10T09:15:00+08:00"
  },
  {
    id: "p-1004",
    sku: "WF-SKIN-102",
    name: "植萃修护精华套装",
    category: "美妆个护",
    price: { amount: 59800, currency: "CNY" },
    stock: 0,
    status: "draft",
    imageUrl:
      "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=400&q=80",
    description: "新品首发套装，等待质检放量。",
    updatedAt: "2026-06-08T14:05:00+08:00"
  },
  {
    id: "p-1005",
    sku: "WF-SHOE-212",
    name: "城市漫步休闲鞋",
    category: "服饰鞋靴",
    price: { amount: 39900, currency: "CNY" },
    stock: 54,
    status: "active",
    imageUrl:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80",
    description: "轻质中底，适合日常通勤和短途旅行。",
    updatedAt: "2026-06-09T11:42:00+08:00"
  },
  {
    id: "p-1006",
    sku: "WF-MUG-077",
    name: "陶瓷随行保温杯",
    category: "家居日用",
    price: { amount: 12900, currency: "CNY" },
    stock: 9,
    status: "archived",
    imageUrl:
      "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=400&q=80",
    description: "旧款清仓，售完后不再补货。",
    updatedAt: "2026-06-07T18:28:00+08:00"
  }
];

const reservations: InventoryReservation[] = [];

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

function findProduct(id: string): Product | undefined {
  return products.find((product) => product.id === id);
}

app.get("/health", (req, res) => {
  sendData<ServiceHealth>(req, res, {
    service,
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.get("/products", (req, res) => {
  const keyword = String(req.query.keyword ?? "").trim().toLowerCase();
  const category = String(req.query.category ?? "").trim();
  const status = String(req.query.status ?? "").trim();

  const filtered = products.filter((product) => {
    const matchesKeyword =
      keyword.length === 0 ||
      product.name.toLowerCase().includes(keyword) ||
      product.sku.toLowerCase().includes(keyword) ||
      product.category.toLowerCase().includes(keyword);
    const matchesCategory = category.length === 0 || product.category === category;
    const matchesStatus = status.length === 0 || product.status === status;
    return matchesKeyword && matchesCategory && matchesStatus;
  });

  sendData(req, res, filtered);
});

app.get("/products/low-stock", (req, res) => {
  const threshold = Number(req.query.threshold ?? 10);
  sendData(
    req,
    res,
    products.filter((product) => product.stock <= threshold)
  );
});

app.get("/products/:id", (req, res) => {
  const product = findProduct(req.params.id);
  if (!product) {
    sendError(req, res, 404, "PRODUCT_NOT_FOUND", "商品不存在");
    return;
  }

  sendData(req, res, product);
});

app.post("/products/:id/reservations", (req, res) => {
  const product = findProduct(req.params.id);
  const orderId = String(req.body?.orderId ?? "").trim();
  const quantity = Number(req.body?.quantity ?? 0);

  if (!product) {
    sendError(req, res, 404, "PRODUCT_NOT_FOUND", "商品不存在");
    return;
  }

  if (orderId.length === 0 || !Number.isInteger(quantity) || quantity <= 0) {
    sendError(req, res, 400, "INVALID_RESERVATION", "预留库存需要有效订单号和数量");
    return;
  }

  if (product.status !== "active") {
    sendError(req, res, 409, "PRODUCT_NOT_ACTIVE", "商品不是可售状态");
    return;
  }

  if (product.stock < quantity) {
    sendError(req, res, 409, "INSUFFICIENT_STOCK", "库存不足", {
      stock: product.stock,
      requested: quantity
    });
    return;
  }

  const now = new Date().toISOString();
  const nextProduct = { ...product, stock: product.stock - quantity, updatedAt: now };
  products = products.map((item) => (item.id === nextProduct.id ? nextProduct : item));

  const reservation: InventoryReservation = {
    orderId,
    productId: product.id,
    quantity,
    reservedAt: now
  };
  reservations.push(reservation);

  sendData(req, res, { product: nextProduct, reservation }, 201);
});

app.post("/products/:id/releases", (req, res) => {
  const product = findProduct(req.params.id);
  const quantity = Number(req.body?.quantity ?? 0);

  if (!product) {
    sendError(req, res, 404, "PRODUCT_NOT_FOUND", "商品不存在");
    return;
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    sendError(req, res, 400, "INVALID_RELEASE", "释放库存需要有效数量");
    return;
  }

  const now = new Date().toISOString();
  const nextProduct = { ...product, stock: product.stock + quantity, updatedAt: now };
  products = products.map((item) => (item.id === nextProduct.id ? nextProduct : item));
  sendData(req, res, nextProduct);
});

app.get("/reservations", (req, res) => {
  sendData(req, res, reservations);
});

app.use((error: Error, req: Request, res: Response, _next: NextFunction) => {
  sendError(req, res, 500, "CATALOG_INTERNAL_ERROR", error.message);
});

app.listen(port, () => {
  console.log(`[${service}] listening on http://localhost:${port}`);
});
