# API 概览

API Gateway 暴露统一前缀 `/api`，前端开发服务器默认把 `/api` 代理到 `http://localhost:4000`。响应结构使用 `packages/shared` 中的共享类型。

## 通用响应

成功：

```json
{
  "data": {},
  "traceId": "trace_xxx"
}
```

失败：

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "资源不存在",
    "details": {}
  },
  "traceId": "trace_xxx"
}
```

## `GET /api/products`

查询商品列表。

### 请求示例

```bash
curl "http://localhost:4000/api/products?keyword=茶&status=active"
```

### 查询参数

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `keyword` | string | 否 | 按 SKU、名称或分类搜索 |
| `category` | string | 否 | 商品分类 |
| `status` | `active` / `draft` / `archived` | 否 | 商品状态 |

### 响应示例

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

## `GET /api/products/:id`

查询商品详情。

```bash
curl "http://localhost:4000/api/products/p-1001"
```

## `GET /api/products/low-stock`

查询低库存商品，默认阈值为 `10`。

```bash
curl "http://localhost:4000/api/products/low-stock?threshold=10"
```

## `GET /api/customers`

查询客户列表。

### 请求示例

```bash
curl "http://localhost:4000/api/customers?segment=vip&keyword=上海"
```

### 查询参数

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `keyword` | string | 否 | 按姓名、手机号、邮箱或城市搜索 |
| `segment` | `new` / `vip` / `wholesale` | 否 | 客户分层 |
| `city` | string | 否 | 城市 |

### 响应示例

```json
{
  "data": [
    {
      "id": "c-2001",
      "name": "林若溪",
      "phone": "138-0102-8891",
      "email": "ruoxi.lin@example.com",
      "segment": "vip",
      "city": "上海",
      "address": "上海市徐汇区漕溪北路 88 号",
      "createdAt": "2025-12-18T10:20:00+08:00"
    }
  ],
  "traceId": "trace_xxx"
}
```

## `GET /api/customers/:id`

查询客户详情。

```bash
curl "http://localhost:4000/api/customers/c-2001"
```

## `GET /api/orders`

查询订单列表。

```bash
curl "http://localhost:4000/api/orders?status=paid&keyword=林"
```

查询参数：

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `keyword` | string | 否 | 按单号或客户姓名搜索 |
| `status` | `pending_payment` / `paid` / `picking` / `shipped` / `completed` / `cancelled` | 否 | 订单状态 |
| `customerId` | string | 否 | 客户 ID |

## `GET /api/orders/:id`

查询订单详情。

```bash
curl "http://localhost:4000/api/orders/o-3001"
```

## `POST /api/orders`

创建订单。订单服务会调用客户服务校验客户，调用商品服务校验商品并预留库存。

### 请求示例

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

### 请求体

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `customerId` | string | 是 | 客户 ID |
| `items` | array | 是 | 商品和数量列表 |
| `items[].productId` | string | 是 | 商品 ID |
| `items[].quantity` | number | 是 | 购买数量 |
| `paymentMethod` | `wechat` / `alipay` / `card` / `bank_transfer` | 是 | 支付方式 |
| `shippingAddress` | string | 否 | 收货地址；不传时使用客户默认地址 |

### 响应示例

```json
{
  "data": {
    "id": "o-1780000000000",
    "orderNo": "SO202606100006",
    "customerId": "c-2001",
    "customerName": "林若溪",
    "items": [
      {
        "productId": "p-1001",
        "sku": "WF-TEA-001",
        "name": "山野冷萃茶礼盒",
        "quantity": 1,
        "unitPrice": { "amount": 16800, "currency": "CNY" },
        "subtotal": { "amount": 16800, "currency": "CNY" }
      }
    ],
    "status": "paid",
    "paymentMethod": "wechat",
    "total": { "amount": 16800, "currency": "CNY" },
    "shippingAddress": "上海市徐汇区漕溪北路 88 号",
    "placedAt": "2026-06-10T12:00:00.000Z",
    "updatedAt": "2026-06-10T12:00:00.000Z"
  },
  "traceId": "trace_xxx"
}
```

## `PATCH /api/orders/:id/status`

更新订单状态。

```bash
curl -X PATCH "http://localhost:4000/api/orders/o-3001/status" \
  -H "Content-Type: application/json" \
  -d '{ "status": "picking" }'
```

状态枚举：

| 状态 | 含义 |
| --- | --- |
| `pending_payment` | 待付款 |
| `paid` | 已付款 |
| `picking` | 拣货中 |
| `shipped` | 已发货 |
| `completed` | 已完成 |
| `cancelled` | 已取消 |

## `GET /api/dashboard/metrics`

查询运营看板指标。

```bash
curl "http://localhost:4000/api/dashboard/metrics"
```

```json
{
  "data": {
    "revenueToday": { "amount": 359500, "currency": "CNY" },
    "ordersToday": 2,
    "pendingShipments": 2,
    "lowStockProducts": 3,
    "conversionRate": 0.087,
    "averageOrderValue": { "amount": 97580, "currency": "CNY" }
  },
  "traceId": "trace_xxx"
}
```
