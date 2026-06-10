import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  Boxes,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Loader2,
  PackagePlus,
  RefreshCw,
  Search,
  Send,
  ShoppingBag,
  Truck,
  Users,
  WalletCards
} from "lucide-react";
import type {
  CreateOrderRequest,
  Customer,
  DashboardMetrics,
  Order,
  OrderStatus,
  Product
} from "@weifuwu/shared";
import { orderStatusLabels } from "@weifuwu/shared";
import { api } from "./api";

type ViewKey = "dashboard" | "products" | "customers" | "orders";

interface DraftLine {
  productId: string;
  quantity: number;
}

const navItems: Array<{ key: ViewKey; label: string; icon: typeof BarChart3 }> = [
  { key: "dashboard", label: "运营概览", icon: BarChart3 },
  { key: "products", label: "商品管理", icon: Boxes },
  { key: "customers", label: "客户管理", icon: Users },
  { key: "orders", label: "订单管理", icon: ClipboardList }
];

const statusTone: Record<OrderStatus, string> = {
  pending_payment: "tone-warn",
  paid: "tone-info",
  picking: "tone-accent",
  shipped: "tone-blue",
  completed: "tone-success",
  cancelled: "tone-muted"
};

const productStatusLabels: Record<Product["status"], string> = {
  active: "在售",
  draft: "草稿",
  archived: "归档"
};

const segmentLabels: Record<Customer["segment"], string> = {
  new: "新客",
  vip: "VIP",
  wholesale: "批发"
};

const paymentLabels: Record<CreateOrderRequest["paymentMethod"], string> = {
  wechat: "微信",
  alipay: "支付宝",
  card: "银行卡",
  bank_transfer: "对公转账"
};

function money(amount?: number): string {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: 0
  }).format((amount ?? 0) / 100);
}

function shortDate(value: string): string {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function stockTone(product: Product): string {
  if (product.stock === 0) {
    return "tone-danger";
  }
  if (product.stock <= 10) {
    return "tone-warn";
  }
  return "tone-success";
}

function App() {
  const [view, setView] = useState<ViewKey>("dashboard");
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>("");
  const [productQuery, setProductQuery] = useState("");
  const [customerQuery, setCustomerQuery] = useState("");
  const [orderQuery, setOrderQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<{
    customerId: string;
    paymentMethod: CreateOrderRequest["paymentMethod"];
    shippingAddress: string;
    items: DraftLine[];
  }>({
    customerId: "",
    paymentMethod: "wechat",
    shippingAddress: "",
    items: [{ productId: "", quantity: 1 }]
  });

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const [nextMetrics, nextProducts, nextCustomers, nextOrders] = await Promise.all([
        api.getDashboardMetrics(),
        api.listProducts(),
        api.listCustomers(),
        api.listOrders()
      ]);
      setMetrics(nextMetrics);
      setProducts(nextProducts);
      setCustomers(nextCustomers);
      setOrders(nextOrders);
      setSelectedOrderId((current) => current || nextOrders[0]?.id || "");
      setDraft((current) => ({
        ...current,
        customerId: current.customerId || nextCustomers[0]?.id || "",
        items: [
          {
            productId: current.items[0]?.productId || nextProducts[0]?.id || "",
            quantity: current.items[0]?.quantity || 1
          }
        ]
      }));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "数据加载失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  const filteredProducts = useMemo(() => {
    const keyword = productQuery.trim().toLowerCase();
    return products.filter(
      (product) =>
        keyword.length === 0 ||
        product.name.toLowerCase().includes(keyword) ||
        product.sku.toLowerCase().includes(keyword) ||
        product.category.toLowerCase().includes(keyword)
    );
  }, [productQuery, products]);

  const filteredCustomers = useMemo(() => {
    const keyword = customerQuery.trim().toLowerCase();
    return customers.filter(
      (customer) =>
        keyword.length === 0 ||
        customer.name.toLowerCase().includes(keyword) ||
        customer.phone.toLowerCase().includes(keyword) ||
        customer.city.toLowerCase().includes(keyword) ||
        customer.email.toLowerCase().includes(keyword)
    );
  }, [customerQuery, customers]);

  const filteredOrders = useMemo(() => {
    const keyword = orderQuery.trim().toLowerCase();
    return orders.filter(
      (order) =>
        keyword.length === 0 ||
        order.orderNo.toLowerCase().includes(keyword) ||
        order.customerName.toLowerCase().includes(keyword) ||
        order.status.toLowerCase().includes(keyword)
    );
  }, [orderQuery, orders]);

  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedOrderId) ?? orders[0],
    [orders, selectedOrderId]
  );

  const draftTotal = useMemo(() => {
    return draft.items.reduce((sum, item) => {
      const product = products.find((entry) => entry.id === item.productId);
      return sum + (product?.price.amount ?? 0) * item.quantity;
    }, 0);
  }, [draft.items, products]);

  async function submitOrder(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const order = await api.createOrder({
        customerId: draft.customerId,
        paymentMethod: draft.paymentMethod,
        shippingAddress: draft.shippingAddress,
        items: draft.items
          .filter((item) => item.productId && item.quantity > 0)
          .map((item) => ({ productId: item.productId, quantity: item.quantity }))
      });
      setOrders((current) => [order, ...current]);
      setSelectedOrderId(order.id);
      setView("orders");
      setDraft((current) => ({
        ...current,
        shippingAddress: "",
        items: [{ productId: products[0]?.id || "", quantity: 1 }]
      }));
      const nextMetrics = await api.getDashboardMetrics();
      setMetrics(nextMetrics);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "创建订单失败");
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(orderId: string, status: OrderStatus) {
    setSaving(true);
    setError(null);
    try {
      const updated = await api.updateOrderStatus(orderId, status);
      setOrders((current) => current.map((order) => (order.id === orderId ? updated : order)));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "状态更新失败");
    } finally {
      setSaving(false);
    }
  }

  function updateDraftLine(index: number, next: Partial<DraftLine>) {
    setDraft((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...next } : item
      )
    }));
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <ShoppingBag size={22} />
          </div>
          <div>
            <strong>微服务电商</strong>
            <span>OrderOps</span>
          </div>
        </div>

        <nav className="nav-list" aria-label="主导航">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                className={view === item.key ? "nav-item active" : "nav-item"}
                onClick={() => setView(item.key)}
                type="button"
              >
                <Icon size={18} />
                <span>{item.label}</span>
                <ChevronRight size={16} />
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">Ecommerce Microservices</p>
            <h1>{navItems.find((item) => item.key === view)?.label}</h1>
          </div>
          <button className="icon-button" onClick={() => void loadData()} type="button">
            {loading ? <Loader2 className="spin" size={18} /> : <RefreshCw size={18} />}
            <span>刷新</span>
          </button>
        </header>

        {error && (
          <div className="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {view === "dashboard" && (
          <section className="view-stack">
            <div className="metric-grid">
              <MetricCard
                icon={WalletCards}
                label="今日营收"
                value={money(metrics?.revenueToday.amount)}
                helper={`${metrics?.ordersToday ?? 0} 单成交`}
              />
              <MetricCard
                icon={ClipboardList}
                label="今日订单"
                value={`${metrics?.ordersToday ?? 0}`}
                helper="实时汇总"
              />
              <MetricCard
                icon={Truck}
                label="待发货"
                value={`${metrics?.pendingShipments ?? 0}`}
                helper="已付款与拣货中"
              />
              <MetricCard
                icon={PackagePlus}
                label="低库存"
                value={`${metrics?.lowStockProducts ?? 0}`}
                helper="库存不高于 10"
              />
              <MetricCard
                icon={BarChart3}
                label="转化率"
                value={`${(((metrics?.conversionRate ?? 0) * 100).toFixed(1))}%`}
                helper="访客到下单"
              />
              <MetricCard
                icon={CheckCircle2}
                label="客单价"
                value={money(metrics?.averageOrderValue.amount)}
                helper="有效订单均值"
              />
            </div>

            <div className="content-grid">
              <section className="panel">
                <PanelTitle title="近期订单" action={`${orders.length} 单`} />
                <OrderTable
                  orders={orders.slice(0, 5)}
                  selectedOrderId={selectedOrder?.id}
                  onSelect={setSelectedOrderId}
                />
              </section>
              <section className="panel">
                <PanelTitle title="库存关注" action={`${products.filter((p) => p.stock <= 10).length} 项`} />
                <div className="product-list">
                  {products
                    .filter((product) => product.stock <= 25)
                    .map((product) => (
                      <article className="product-row" key={product.id}>
                        <img src={product.imageUrl} alt="" />
                        <div>
                          <strong>{product.name}</strong>
                          <span>{product.sku}</span>
                        </div>
                        <span className={`status-pill ${stockTone(product)}`}>{product.stock}</span>
                      </article>
                    ))}
                </div>
              </section>
            </div>
          </section>
        )}

        {view === "products" && (
          <section className="panel">
            <PanelTitle title="商品列表" action={`${filteredProducts.length} 项`} />
            <SearchBox value={productQuery} onChange={setProductQuery} placeholder="搜索商品、SKU、分类" />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>商品</th>
                    <th>分类</th>
                    <th>价格</th>
                    <th>库存</th>
                    <th>状态</th>
                    <th>更新时间</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <div className="identity-cell">
                          <img src={product.imageUrl} alt="" />
                          <div>
                            <strong>{product.name}</strong>
                            <span>{product.sku}</span>
                          </div>
                        </div>
                      </td>
                      <td>{product.category}</td>
                      <td>{money(product.price.amount)}</td>
                      <td>
                        <span className={`status-pill ${stockTone(product)}`}>{product.stock}</span>
                      </td>
                      <td>
                        <span className="status-pill tone-muted">
                          {productStatusLabels[product.status]}
                        </span>
                      </td>
                      <td>{shortDate(product.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {view === "customers" && (
          <section className="panel">
            <PanelTitle title="客户列表" action={`${filteredCustomers.length} 位`} />
            <SearchBox value={customerQuery} onChange={setCustomerQuery} placeholder="搜索姓名、手机、城市、邮箱" />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>客户</th>
                    <th>分层</th>
                    <th>城市</th>
                    <th>手机</th>
                    <th>邮箱</th>
                    <th>创建时间</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id}>
                      <td>
                        <div className="avatar-cell">
                          <span>{customer.name.slice(0, 1)}</span>
                          <div>
                            <strong>{customer.name}</strong>
                            <small>{customer.address}</small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="status-pill tone-accent">
                          {segmentLabels[customer.segment]}
                        </span>
                      </td>
                      <td>{customer.city}</td>
                      <td>{customer.phone}</td>
                      <td>{customer.email}</td>
                      <td>{shortDate(customer.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {view === "orders" && (
          <section className="orders-layout">
            <div className="panel">
              <PanelTitle title="订单队列" action={`${filteredOrders.length} 单`} />
              <SearchBox value={orderQuery} onChange={setOrderQuery} placeholder="搜索单号、客户、状态" />
              <OrderTable
                orders={filteredOrders}
                selectedOrderId={selectedOrder?.id}
                onSelect={setSelectedOrderId}
              />
            </div>

            <div className="side-stack">
              <section className="panel">
                <PanelTitle title="订单明细" action={selectedOrder?.orderNo ?? "未选择"} />
                {selectedOrder ? (
                  <div className="detail-stack">
                    <div className="detail-head">
                      <div>
                        <strong>{selectedOrder.customerName}</strong>
                        <span>{selectedOrder.shippingAddress}</span>
                      </div>
                      <span className={`status-pill ${statusTone[selectedOrder.status]}`}>
                        {orderStatusLabels[selectedOrder.status]}
                      </span>
                    </div>
                    <div className="line-items">
                      {selectedOrder.items.map((item) => (
                        <div className="line-item" key={`${selectedOrder.id}-${item.productId}`}>
                          <span>{item.name}</span>
                          <small>
                            {item.quantity} x {money(item.unitPrice.amount)}
                          </small>
                          <strong>{money(item.subtotal.amount)}</strong>
                        </div>
                      ))}
                    </div>
                    <div className="total-row">
                      <span>合计</span>
                      <strong>{money(selectedOrder.total.amount)}</strong>
                    </div>
                    <div className="status-actions">
                      {(["paid", "picking", "shipped", "completed", "cancelled"] as OrderStatus[]).map(
                        (status) => (
                          <button
                            className="small-button"
                            disabled={saving || selectedOrder.status === status}
                            key={status}
                            onClick={() => void updateStatus(selectedOrder.id, status)}
                            type="button"
                          >
                            {orderStatusLabels[status]}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="empty-state">暂无订单</div>
                )}
              </section>

              <section className="panel">
                <PanelTitle title="创建订单" action={money(draftTotal)} />
                <form className="order-form" onSubmit={(event) => void submitOrder(event)}>
                  <label>
                    <span>客户</span>
                    <select
                      value={draft.customerId}
                      onChange={(event) =>
                        setDraft((current) => ({ ...current, customerId: event.target.value }))
                      }
                    >
                      {customers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name} · {customer.city}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <span>商品</span>
                    <select
                      value={draft.items[0]?.productId ?? ""}
                      onChange={(event) => updateDraftLine(0, { productId: event.target.value })}
                    >
                      {products
                        .filter((product) => product.status === "active")
                        .map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.name} · 库存 {product.stock}
                          </option>
                        ))}
                    </select>
                  </label>

                  <div className="form-row">
                    <label>
                      <span>数量</span>
                      <input
                        min={1}
                        type="number"
                        value={draft.items[0]?.quantity ?? 1}
                        onChange={(event) =>
                          updateDraftLine(0, { quantity: Number(event.target.value) })
                        }
                      />
                    </label>
                    <label>
                      <span>支付</span>
                      <select
                        value={draft.paymentMethod}
                        onChange={(event) =>
                          setDraft((current) => ({
                            ...current,
                            paymentMethod: event.target
                              .value as CreateOrderRequest["paymentMethod"]
                          }))
                        }
                      >
                        {Object.entries(paymentLabels).map(([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label>
                    <span>收货地址</span>
                    <textarea
                      value={draft.shippingAddress}
                      onChange={(event) =>
                        setDraft((current) => ({ ...current, shippingAddress: event.target.value }))
                      }
                      placeholder="留空使用客户默认地址"
                    />
                  </label>

                  <button className="primary-button" disabled={saving} type="submit">
                    {saving ? <Loader2 className="spin" size={17} /> : <Send size={17} />}
                    <span>提交订单</span>
                  </button>
                </form>
              </section>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  helper
}: {
  icon: typeof BarChart3;
  label: string;
  value: string;
  helper: string;
}) {
  return (
    <article className="metric-card">
      <div className="metric-icon">
        <Icon size={19} />
      </div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{helper}</small>
    </article>
  );
}

function PanelTitle({ title, action }: { title: string; action: string }) {
  return (
    <div className="panel-title">
      <h2>{title}</h2>
      <span>{action}</span>
    </div>
  );
}

function SearchBox({
  value,
  onChange,
  placeholder
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="search-box">
      <Search size={17} />
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    </label>
  );
}

function OrderTable({
  orders,
  selectedOrderId,
  onSelect
}: {
  orders: Order[];
  selectedOrderId?: string;
  onSelect: (orderId: string) => void;
}) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>单号</th>
            <th>客户</th>
            <th>金额</th>
            <th>状态</th>
            <th>下单时间</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr
              className={order.id === selectedOrderId ? "selected-row" : ""}
              key={order.id}
              onClick={() => onSelect(order.id)}
            >
              <td>
                <strong>{order.orderNo}</strong>
              </td>
              <td>{order.customerName}</td>
              <td>{money(order.total.amount)}</td>
              <td>
                <span className={`status-pill ${statusTone[order.status]}`}>
                  {orderStatusLabels[order.status]}
                </span>
              </td>
              <td>{shortDate(order.placedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default App;
