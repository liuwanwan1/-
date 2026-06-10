# 微服务电商平台 / 订单管理系统

这是一个前后端分离、基于微服务拆分的电商平台与订单管理系统 monorepo。前端提供运营管理台，后端通过 API Gateway 聚合商品、客户、订单和看板指标能力，各服务通过 HTTP API 与共享 TypeScript 类型保持契约一致。

## 架构概览

```mermaid
flowchart LR
  Browser[运营端浏览器] --> Web[apps/web<br/>Vite + React<br/>:5173]
  Web --> Gateway[services/api-gateway<br/>API Gateway<br/>:4000]
  Gateway --> Catalog[services/catalog-service<br/>商品服务<br/>:4101]
  Gateway --> Customer[services/customer-service<br/>客户服务<br/>:4102]
  Gateway --> Order[services/order-service<br/>订单服务<br/>:4103]
  Order --> Catalog
  Order --> Customer
  Shared[packages/shared<br/>共享类型与契约] -.-> Web
  Shared -.-> Gateway
  Shared -.-> Catalog
  Shared -.-> Customer
  Shared -.-> Order
```

## 功能

- 运营概览：今日营收、今日订单、待发货、低库存、转化率、客单价。
- 商品管理：商品列表、分类、价格、库存和上下架状态。
- 客户管理：客户列表、分层、城市、联系方式和地址。
- 订单管理：订单列表、订单明细、创建订单、订单状态流转。
- 微服务后端：网关、商品服务、客户服务、订单服务均可独立启动。
- 开发编排：支持 npm workspace 本地运行，也提供 Docker Compose 开发模式。

## 服务划分

| 模块 | 路径 | 职责 |
| --- | --- | --- |
| 前端应用 | `apps/web` | 订单、商品、客户和数据看板管理界面 |
| API Gateway | `services/api-gateway` | 统一 `/api/*` 入口、跨服务转发、错误格式归一 |
| 商品服务 | `services/catalog-service` | 商品列表、详情、库存预留、库存释放、低库存查询 |
| 客户服务 | `services/customer-service` | 客户列表、详情和筛选搜索 |
| 订单服务 | `services/order-service` | 下单、订单查询、状态更新、看板指标 |
| 共享包 | `packages/shared` | 共享类型、API envelope、订单状态枚举 |

## 端口

| 进程 | 默认端口 | 本地 URL |
| --- | ---: | --- |
| 前端应用 | 5173 | `http://localhost:5173` |
| API Gateway | 4000 | `http://localhost:4000` |
| 商品服务 | 4101 | `http://localhost:4101` |
| 客户服务 | 4102 | `http://localhost:4102` |
| 订单服务 | 4103 | `http://localhost:4103` |

## 本地开发

要求 Node.js `>=20.10`、npm `>=10`。

```bash
npm install
npm run dev
```

`npm run dev` 会并行启动网关、三个领域服务和前端应用。前端访问：

```text
http://localhost:5173
```

单独启动某个 workspace：

```bash
npm run dev -w services/api-gateway
npm run dev -w services/catalog-service
npm run dev -w services/customer-service
npm run dev -w services/order-service
npm run dev -w apps/web
```

## 构建与检查

```bash
npm run typecheck
npm run build
```

## API 示例

所有浏览器请求建议从 API Gateway 进入，基础地址为 `http://localhost:4000`。响应统一使用：

```json
{
  "data": {},
  "traceId": "trace_xxx"
}
```

### 商品列表

```bash
curl "http://localhost:4000/api/products?keyword=茶&status=active"
```

```json
{
  "data": [
    {
      "id": "p-1001",
      "sku": "WF-TEA-001",
      "name": "山野冷萃茶礼盒",
      "category": "食品饮品",
      "price": { "amount": 16800, "currency": "CNY" },
      "stock": 128,
      "status": "active",
      "imageUrl": "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=400&q=80",
      "description": "适合企业福利和节日礼赠的冷萃茶组合。",
      "updatedAt": "2026-06-10T08:30:00+08:00"
    }
  ],
  "traceId": "trace_xxx"
}
```

### 客户列表

```bash
curl "http://localhost:4000/api/customers?segment=vip&keyword=上海"
```

### 创建订单

```bash
curl -X POST "http://localhost:4000/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "c-2001",
    "items": [{ "productId": "p-1001", "quantity": 1 }],
    "paymentMethod": "wechat",
    "shippingAddress": "上海市徐汇区漕溪北路 88 号"
  }'
```

### 更新订单状态

```bash
curl -X PATCH "http://localhost:4000/api/orders/o-3001/status" \
  -H "Content-Type: application/json" \
  -d '{ "status": "picking" }'
```

### 看板指标

```bash
curl "http://localhost:4000/api/dashboard/metrics"
```

## Docker Compose

复制环境变量模板后启动：

```bash
cp .env.example .env
docker compose up --build
```

Compose 使用 `node:20-alpine`，每个容器以开发模式执行 `npm install` 和对应 workspace 的 `npm run dev`，并映射端口 `4000`、`4101`、`4102`、`4103`、`5173`。

更多说明见：

- [架构设计](docs/architecture.md)
- [本地开发指南](docs/development.md)
- [API 概览](docs/api.md)
