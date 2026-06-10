# 架构设计

## 目标

本项目采用前后端分离和微服务拆分方式构建电商平台 / 订单管理系统。设计目标是让前端只依赖统一 API Gateway，让商品、客户、订单等业务域可以独立开发、测试和部署，同时通过 `packages/shared` 维护跨服务共享的 TypeScript 契约。

## 服务拓扑

```mermaid
flowchart TB
  subgraph Client[客户端层]
    Web[apps/web<br/>运营管理前端<br/>5173]
  end

  subgraph Edge[接入层]
    Gateway[services/api-gateway<br/>统一 API 入口<br/>4000]
  end

  subgraph Domain[领域服务层]
    Catalog[services/catalog-service<br/>商品与库存<br/>4101]
    Customer[services/customer-service<br/>客户资料<br/>4102]
    Order[services/order-service<br/>订单交易<br/>4103]
  end

  subgraph Contract[共享契约]
    Shared[packages/shared<br/>类型、请求、响应、状态枚举]
  end

  Web --> Gateway
  Gateway --> Catalog
  Gateway --> Customer
  Gateway --> Order
  Order --> Catalog
  Order --> Customer
  Shared -.-> Web
  Shared -.-> Gateway
  Shared -.-> Catalog
  Shared -.-> Customer
  Shared -.-> Order
```

## 服务职责

| 服务 | 路径 | 对外能力 | 上游依赖 | 下游依赖 |
| --- | --- | --- | --- | --- |
| Web | `apps/web` | 管理后台 UI、数据展示、表单提交 | 浏览器用户 | API Gateway |
| API Gateway | `services/api-gateway` | `/api/products`、`/api/customers`、`/api/orders`、`/api/dashboard/metrics` | Web | 商品、客户、订单服务 |
| 商品服务 | `services/catalog-service` | 商品列表、商品详情、库存查询、库存扣减 / 释放 | Gateway、订单服务 | 无 |
| 客户服务 | `services/customer-service` | 客户列表、客户详情、客户创建与更新 | Gateway、订单服务 | 无 |
| 订单服务 | `services/order-service` | 创建订单、订单查询、状态变更、订单统计 | Gateway | 商品服务、客户服务 |
| 共享包 | `packages/shared` | `Product`、`Customer`、`Order`、`DashboardMetrics` 等类型 | 所有 TS workspace | 无 |

## 端口规划

| 服务 | 环境变量 | 端口 | 本地地址 | Compose 内部地址 |
| --- | --- | ---: | --- | --- |
| API Gateway | `API_GATEWAY_PORT` | 4000 | `http://localhost:4000` | `http://api-gateway:4000` |
| 商品服务 | `CATALOG_SERVICE_PORT` | 4101 | `http://localhost:4101` | `http://catalog-service:4101` |
| 客户服务 | `CUSTOMER_SERVICE_PORT` | 4102 | `http://localhost:4102` | `http://customer-service:4102` |
| 订单服务 | `ORDER_SERVICE_PORT` | 4103 | `http://localhost:4103` | `http://order-service:4103` |
| 前端 | `WEB_PORT` | 5173 | `http://localhost:5173` | `http://web:5173` |

## 请求流

1. 浏览器访问 `apps/web`。
2. 前端开发服务器将 `/api` 请求代理到 API Gateway，默认目标为 `VITE_API_PROXY_TARGET=http://localhost:4000`。
3. Gateway 将 `/api/products` 转发或聚合到商品服务。
4. Gateway 将 `/api/customers` 转发或聚合到客户服务。
5. Gateway 将 `/api/orders` 转发到订单服务；订单服务可按业务需要查询客户与商品库存。
6. Gateway 将 `/api/dashboard/metrics` 聚合订单、商品等服务指标后返回。

## API 响应约定

成功响应使用 `ApiEnvelope<T>`：

```json
{
  "data": {},
  "traceId": "trace_01HX..."
}
```

失败响应使用 `ApiErrorEnvelope`：

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "请求参数不合法",
    "details": {}
  },
  "traceId": "trace_01HX..."
}
```

`traceId` 应由 Gateway 生成或透传，便于跨服务日志关联。
