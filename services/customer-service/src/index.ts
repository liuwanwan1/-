import { randomUUID } from "node:crypto";
import express, { type NextFunction, type Request, type Response } from "express";
import type { ApiEnvelope, Customer, ServiceHealth } from "@weifuwu/shared";

const app = express();
const port = Number(process.env.PORT ?? 4102);
const service = "customer-service";

const customers: Customer[] = [
  {
    id: "c-2001",
    name: "林若溪",
    phone: "138-0102-8891",
    email: "ruoxi.lin@example.com",
    segment: "vip",
    city: "上海",
    address: "上海市徐汇区漕溪北路 88 号",
    createdAt: "2025-12-18T10:20:00+08:00"
  },
  {
    id: "c-2002",
    name: "周启明",
    phone: "139-2201-7618",
    email: "qiming.zhou@example.com",
    segment: "wholesale",
    city: "广州",
    address: "广州市天河区珠江新城华夏路 16 号",
    createdAt: "2026-01-08T13:35:00+08:00"
  },
  {
    id: "c-2003",
    name: "陈思远",
    phone: "137-5510-3209",
    email: "siyuan.chen@example.com",
    segment: "new",
    city: "杭州",
    address: "杭州市西湖区文三路 478 号",
    createdAt: "2026-06-02T09:12:00+08:00"
  },
  {
    id: "c-2004",
    name: "王嘉禾",
    phone: "136-9077-5120",
    email: "jiahe.wang@example.com",
    segment: "vip",
    city: "成都",
    address: "成都市锦江区东大街 99 号",
    createdAt: "2025-09-22T15:45:00+08:00"
  },
  {
    id: "c-2005",
    name: "赵明轩",
    phone: "135-6608-4033",
    email: "mingxuan.zhao@example.com",
    segment: "new",
    city: "北京",
    address: "北京市朝阳区望京街 10 号",
    createdAt: "2026-05-28T17:06:00+08:00"
  }
];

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
  message: string
): void {
  res.status(status).json({
    error: { code, message },
    traceId: traceId(req)
  });
}

app.get("/health", (req, res) => {
  sendData<ServiceHealth>(req, res, {
    service,
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

app.get("/customers", (req, res) => {
  const keyword = String(req.query.keyword ?? "").trim().toLowerCase();
  const segment = String(req.query.segment ?? "").trim();
  const city = String(req.query.city ?? "").trim();

  const filtered = customers.filter((customer) => {
    const matchesKeyword =
      keyword.length === 0 ||
      customer.name.toLowerCase().includes(keyword) ||
      customer.phone.toLowerCase().includes(keyword) ||
      customer.email.toLowerCase().includes(keyword) ||
      customer.city.toLowerCase().includes(keyword);
    const matchesSegment = segment.length === 0 || customer.segment === segment;
    const matchesCity = city.length === 0 || customer.city === city;
    return matchesKeyword && matchesSegment && matchesCity;
  });

  sendData(req, res, filtered);
});

app.get("/customers/:id", (req, res) => {
  const customer = customers.find((item) => item.id === req.params.id);
  if (!customer) {
    sendError(req, res, 404, "CUSTOMER_NOT_FOUND", "客户不存在");
    return;
  }

  sendData(req, res, customer);
});

app.use((error: Error, req: Request, res: Response, _next: NextFunction) => {
  sendError(req, res, 500, "CUSTOMER_INTERNAL_ERROR", error.message);
});

app.listen(port, () => {
  console.log(`[${service}] listening on http://localhost:${port}`);
});
