import type {
  Customer,
  DashboardMetrics,
  Order,
  Product
} from "@weifuwu/shared";

export const products: Product[] = [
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

export const customers: Customer[] = [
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

export const orders: Order[] = [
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

export const dashboardMetrics: DashboardMetrics = {
  revenueToday: { amount: 359500, currency: "CNY" },
  ordersToday: 26,
  pendingShipments: 11,
  lowStockProducts: 3,
  conversionRate: 0.087,
  averageOrderValue: { amount: 13827, currency: "CNY" }
};
