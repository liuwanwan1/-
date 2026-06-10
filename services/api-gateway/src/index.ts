import { randomUUID } from "node:crypto";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import type { ApiEnvelope, ServiceHealth } from "@weifuwu/shared";

const app = express();
const port = Number(process.env.PORT ?? 4000);
const service = "api-gateway";
const catalogServiceUrl = stripTrailingSlash(
  process.env.CATALOG_SERVICE_URL ?? "http://localhost:4101"
);
const customerServiceUrl = stripTrailingSlash(
  process.env.CUSTOMER_SERVICE_URL ?? "http://localhost:4102"
);
const orderServiceUrl = stripTrailingSlash(process.env.ORDER_SERVICE_URL ?? "http://localhost:4103");

class GatewayError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown
  ) {
    super(message);
  }
}

app.use(cors());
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

function withQuery(path: string, req: Request): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(req.query)) {
    if (typeof value === "string") {
      search.set(key, value);
    }
  }

  const serialized = search.toString();
  return serialized ? `${path}?${serialized}` : path;
}

async function forward<T>(
  req: Request,
  serviceUrl: string,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${serviceUrl}${withQuery(path, req)}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      "x-trace-id": traceId(req),
      ...options.headers
    }
  }).catch((error: unknown) => {
    throw new GatewayError(502, "UPSTREAM_UNAVAILABLE", "上游服务不可用", {
      reason: error instanceof Error ? error.message : String(error)
    });
  });

  const payload = (await response.json().catch(() => undefined)) as
    | ApiEnvelope<T>
    | { error?: unknown }
    | undefined;

  if (!payload || typeof payload !== "object") {
    throw new GatewayError(502, "UPSTREAM_INVALID_RESPONSE", "上游服务响应无效");
  }

  if (!response.ok) {
    throw new GatewayError(response.status, "UPSTREAM_ERROR", "上游服务请求失败", payload);
  }

  return (payload as ApiEnvelope<T>).data;
}

function body(req: Request): RequestInit {
  return {
    body: JSON.stringify(req.body)
  };
}

function stripTrailingSlash(value: string): string {
  return value.replace(/\/$/, "");
}

app.get("/health", async (req, res) => {
  const dependencies = await Promise.allSettled([
    forward<ServiceHealth>(req, catalogServiceUrl, "/health"),
    forward<ServiceHealth>(req, customerServiceUrl, "/health"),
    forward<ServiceHealth>(req, orderServiceUrl, "/health")
  ]);

  sendData(req, res, {
    service,
    status: dependencies.every((item) => item.status === "fulfilled") ? "ok" : "degraded",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    dependencies: dependencies.map((item) =>
      item.status === "fulfilled"
        ? item.value
        : { service: "unknown", status: "degraded", message: String(item.reason) }
    )
  });
});

app.get("/api/products/low-stock", async (req, res, next) => {
  try {
    sendData(req, res, await forward(req, catalogServiceUrl, "/products/low-stock"));
  } catch (error) {
    next(error);
  }
});

app.get("/api/products", async (req, res, next) => {
  try {
    sendData(req, res, await forward(req, catalogServiceUrl, "/products"));
  } catch (error) {
    next(error);
  }
});

app.get("/api/products/:id", async (req, res, next) => {
  try {
    sendData(req, res, await forward(req, catalogServiceUrl, `/products/${req.params.id}`));
  } catch (error) {
    next(error);
  }
});

app.get("/api/customers", async (req, res, next) => {
  try {
    sendData(req, res, await forward(req, customerServiceUrl, "/customers"));
  } catch (error) {
    next(error);
  }
});

app.get("/api/customers/:id", async (req, res, next) => {
  try {
    sendData(req, res, await forward(req, customerServiceUrl, `/customers/${req.params.id}`));
  } catch (error) {
    next(error);
  }
});

app.get("/api/orders", async (req, res, next) => {
  try {
    sendData(req, res, await forward(req, orderServiceUrl, "/orders"));
  } catch (error) {
    next(error);
  }
});

app.get("/api/orders/:id", async (req, res, next) => {
  try {
    sendData(req, res, await forward(req, orderServiceUrl, `/orders/${req.params.id}`));
  } catch (error) {
    next(error);
  }
});

app.post("/api/orders", async (req, res, next) => {
  try {
    sendData(
      req,
      res,
      await forward(req, orderServiceUrl, "/orders", {
        method: "POST",
        ...body(req)
      }),
      201
    );
  } catch (error) {
    next(error);
  }
});

app.patch("/api/orders/:id/status", async (req, res, next) => {
  try {
    sendData(
      req,
      res,
      await forward(req, orderServiceUrl, `/orders/${req.params.id}/status`, {
        method: "PATCH",
        ...body(req)
      })
    );
  } catch (error) {
    next(error);
  }
});

app.get("/api/dashboard/metrics", async (req, res, next) => {
  try {
    sendData(req, res, await forward(req, orderServiceUrl, "/dashboard/metrics"));
  } catch (error) {
    next(error);
  }
});

app.use((req, res) => {
  sendError(req, res, 404, "ROUTE_NOT_FOUND", `接口不存在：${req.method} ${req.path}`);
});

app.use((error: Error, req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof GatewayError) {
    sendError(req, res, error.status, error.code, error.message, error.details);
    return;
  }

  sendError(req, res, 500, "GATEWAY_INTERNAL_ERROR", error.message);
});

app.listen(port, () => {
  console.log(`[${service}] listening on http://localhost:${port}`);
});
