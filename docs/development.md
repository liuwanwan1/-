# 本地开发指南

## 环境要求

- Node.js `>=20.10`
- npm `>=10`
- Docker Desktop 或兼容 Docker Compose 的运行时，可选

## 安装依赖

在仓库根目录执行：

```bash
npm install
```

## 启动全部服务

```bash
npm run dev
```

根 `dev` 脚本会并行启动以下 workspace：

| workspace | 说明 | 默认端口 |
| --- | --- | ---: |
| `services/api-gateway` | API Gateway | 4000 |
| `services/catalog-service` | 商品服务 | 4101 |
| `services/customer-service` | 客户服务 | 4102 |
| `services/order-service` | 订单服务 | 4103 |
| `apps/web` | 前端应用 | 5173 |

## 单服务运行

```bash
npm run dev -w services/api-gateway
npm run dev -w services/catalog-service
npm run dev -w services/customer-service
npm run dev -w services/order-service
npm run dev -w apps/web
```

如果只修改共享类型，可以单独启动共享包的 TypeScript watch：

```bash
npm run dev -w packages/shared
```

## 构建

构建所有 workspace：

```bash
npm run build
```

构建指定 workspace：

```bash
npm run build -w services/api-gateway
npm run build -w services/catalog-service
npm run build -w services/customer-service
npm run build -w services/order-service
npm run build -w apps/web
npm run build -w packages/shared
```

## 类型检查

检查所有 workspace：

```bash
npm run typecheck
```

检查指定 workspace：

```bash
npm run typecheck -w services/api-gateway
npm run typecheck -w services/catalog-service
npm run typecheck -w services/customer-service
npm run typecheck -w services/order-service
npm run typecheck -w apps/web
npm run typecheck -w packages/shared
```

## Docker Compose 开发模式

复制环境变量：

```bash
cp .env.example .env
```

启动：

```bash
docker compose up --build
```

停止并清理容器：

```bash
docker compose down
```

Compose 中每个服务都使用 `node:20-alpine`，挂载当前仓库到 `/app`，执行 `npm install` 后再执行对应 workspace 的 `npm run dev`。这是开发编排方式，适合本地联调；生产部署应改为构建镜像、运行编译产物，并接入真实数据库、缓存、消息队列和日志采集。

## 常用环境变量

| 变量 | 用途 | 默认值 |
| --- | --- | --- |
| `API_GATEWAY_PORT` | API Gateway 监听端口 | `4000` |
| `CATALOG_SERVICE_PORT` | 商品服务监听端口 | `4101` |
| `CUSTOMER_SERVICE_PORT` | 客户服务监听端口 | `4102` |
| `ORDER_SERVICE_PORT` | 订单服务监听端口 | `4103` |
| `WEB_PORT` | 前端开发服务器端口 | `5173` |
| `VITE_API_PROXY_TARGET` | 前端开发服务器代理 `/api` 的目标地址 | `http://localhost:4000` |
| `CATALOG_SERVICE_URL` | Gateway / 订单服务访问商品服务的地址 | `http://localhost:4101` |
| `CUSTOMER_SERVICE_URL` | Gateway / 订单服务访问客户服务的地址 | `http://localhost:4102` |
| `ORDER_SERVICE_URL` | Gateway 访问订单服务的地址 | `http://localhost:4103` |
