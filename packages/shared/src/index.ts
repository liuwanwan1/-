export type ID = string;

export interface Money {
  amount: number;
  currency: "CNY";
}

export interface Product {
  id: ID;
  sku: string;
  name: string;
  category: string;
  price: Money;
  stock: number;
  status: "active" | "draft" | "archived";
  imageUrl: string;
  description: string;
  updatedAt: string;
}

export interface Customer {
  id: ID;
  name: string;
  phone: string;
  email: string;
  segment: "new" | "vip" | "wholesale";
  city: string;
  address: string;
  createdAt: string;
}

export interface OrderItem {
  productId: ID;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: Money;
  subtotal: Money;
}

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "picking"
  | "shipped"
  | "completed"
  | "cancelled";

export interface Order {
  id: ID;
  orderNo: string;
  customerId: ID;
  customerName: string;
  items: OrderItem[];
  status: OrderStatus;
  paymentMethod: "wechat" | "alipay" | "card" | "bank_transfer";
  total: Money;
  shippingAddress: string;
  placedAt: string;
  updatedAt: string;
}

export interface InventoryReservation {
  orderId: ID;
  productId: ID;
  quantity: number;
  reservedAt: string;
}

export interface DashboardMetrics {
  revenueToday: Money;
  ordersToday: number;
  pendingShipments: number;
  lowStockProducts: number;
  conversionRate: number;
  averageOrderValue: Money;
}

export interface ApiEnvelope<T> {
  data: T;
  traceId: string;
}

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  traceId: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ServiceHealth {
  service: string;
  status: "ok" | "degraded";
  uptime: number;
  timestamp: string;
}

export interface CreateOrderRequest {
  customerId: ID;
  items: Array<{
    productId: ID;
    quantity: number;
  }>;
  paymentMethod: Order["paymentMethod"];
  shippingAddress?: string;
}

export interface UpdateOrderStatusRequest {
  status: OrderStatus;
}

export interface CreateProductRequest {
  sku: string;
  name: string;
  category: string;
  price: Money;
  stock: number;
  status?: Product["status"];
  imageUrl?: string;
  description?: string;
}

export interface CreateCustomerRequest {
  name: string;
  phone: string;
  email: string;
  segment?: Customer["segment"];
  city: string;
  address: string;
}

export const orderStatusLabels: Record<OrderStatus, string> = {
  pending_payment: "待付款",
  paid: "已付款",
  picking: "拣货中",
  shipped: "已发货",
  completed: "已完成",
  cancelled: "已取消"
};
