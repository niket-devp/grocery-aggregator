export const MOCK_CATEGORIES = [
  { id: 'fruits-veg', name: 'Fruits & Veg', icon: '🥬', itemCount: 42 },
  { id: 'dairy', name: 'Dairy & Bakery', icon: '🥛', itemCount: 28 },
  { id: 'staples', name: 'Staples & Grains', icon: '🌾', itemCount: 35 },
  { id: 'beverages', name: 'Beverages', icon: '🧃', itemCount: 19 },
];

export const MOCK_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'Organic Farm Milk',
    category: 'dairy',
    unit: '1 L',
    price: 64,
    mrp: 72,
    discountPercent: 11,
    rating: 4.7,
    stock: 24,
    shopName: 'Green Valley Mart',
    emoji: '🥛',
  },
  {
    id: 'prod-2',
    name: 'Fresh Shimla Apples',
    category: 'fruits-veg',
    unit: '1 kg',
    price: 149,
    mrp: 180,
    discountPercent: 17,
    rating: 4.5,
    stock: 4,
    shopName: 'FreshBasket Hub',
    emoji: '🍎',
  },
  {
    id: 'prod-3',
    name: 'Basmati Rice Premium',
    category: 'staples',
    unit: '5 kg',
    price: 499,
    mrp: 560,
    discountPercent: 11,
    rating: 4.8,
    stock: 15,
    shopName: 'Green Valley Mart',
    emoji: '🍚',
  },
  {
    id: 'prod-4',
    name: 'Cold Pressed Orange Juice',
    category: 'beverages',
    unit: '500 ml',
    price: 95,
    mrp: 110,
    discountPercent: 14,
    rating: 4.3,
    stock: 0,
    shopName: 'City Fresh Store',
    emoji: '🍊',
  },
];

// Static UI-validation entries keyed strictly by sample pincode when backend is offline
export const PREVIEW_PRODUCTS_BY_PINCODE = {
  '411001': MOCK_PRODUCTS,
  '400001': [
    {
      id: 'mum-1',
      name: 'Whole Wheat Brown Bread',
      category: 'dairy',
      unit: '400 g',
      price: 48,
      mrp: 55,
      discountPercent: 13,
      rating: 4.6,
      stock: 18,
      shopName: 'Marine Mart 400001',
      emoji: '🍞',
    },
    {
      id: 'mum-2',
      name: 'Alphonso Mangoes',
      category: 'fruits-veg',
      unit: '1 kg',
      price: 399,
      mrp: 450,
      discountPercent: 11,
      rating: 4.9,
      stock: 5,
      shopName: 'Colaba Fresh 400001',
      emoji: '🥭',
    },
  ],
};

export const MOCK_CUSTOMER_ORDERS = [
  {
    id: 'ORD-1042',
    date: '2026-12-11',
    shopName: 'Green Valley Mart',
    itemsSummary: 'Organic Farm Milk (2), Basmati Rice Premium (1)',
    total: 627,
    status: 'out_for_delivery',
    deliveryPartner: 'Rohan Verma',
    canRate: false,
  },
  {
    id: 'ORD-1035',
    date: '2026-12-09',
    shopName: 'FreshBasket Hub',
    itemsSummary: 'Fresh Shimla Apples (1)',
    total: 149,
    status: 'delivered',
    deliveryPartner: 'Amit Pawar',
    canRate: true,
  },
];

export const MOCK_LOW_STOCK_ALERTS = [
  {
    id: 'alert-1',
    title: 'Low Stock Alert — FreshBasket Hub',
    message: 'Fresh Shimla Apples (1 kg) has only 4 units remaining.',
    timestamp: '2 mins ago',
    variant: 'warning',
  },
  {
    id: 'alert-2',
    title: 'Out of Stock — City Fresh Store',
    message: 'Cold Pressed Orange Juice (500 ml) reached 0 units.',
    timestamp: '14 mins ago',
    variant: 'danger',
  },
];

export const MOCK_SHOP_STOCK = [
  { id: 'stk-1', shopName: 'Green Valley Mart', product: 'Organic Farm Milk', stock: 24, status: 'in_stock' },
  { id: 'stk-2', shopName: 'FreshBasket Hub', product: 'Fresh Shimla Apples', stock: 4, status: 'low_stock' },
  { id: 'stk-3', shopName: 'City Fresh Store', product: 'Cold Pressed Orange Juice', stock: 0, status: 'out_of_stock' },
  { id: 'stk-4', shopName: 'Green Valley Mart', product: 'Basmati Rice Premium', stock: 15, status: 'in_stock' },
];

export const MOCK_SHOPKEEPERS = [
  { id: 'sk-1', name: 'Green Valley Mart', owner: 'Ramesh Patel', city: 'Pune (411001)', status: 'active' },
  { id: 'sk-2', name: 'FreshBasket Hub', owner: 'Sneha Kulkarni', city: 'Pune (411001)', status: 'pending' },
  { id: 'sk-3', name: 'Marine Mart', owner: 'Vikram Joshi', city: 'Mumbai (400001)', status: 'active' },
];

export const MOCK_MASTER_PRODUCTS = [
  { id: 'mp-1', name: 'Organic Farm Milk', category: 'Dairy & Bakery', unit: '1 L', mrp: 72, status: 'active' },
  { id: 'mp-2', name: 'Fresh Shimla Apples', category: 'Fruits & Veg', unit: '1 kg', mrp: 180, status: 'active' },
  { id: 'mp-3', name: 'Basmati Rice Premium', category: 'Staples & Grains', unit: '5 kg', mrp: 560, status: 'active' },
];

export const MOCK_PERMISSION_REQUESTS = [
  { id: 'pr-1', shopName: 'FreshBasket Hub', productName: 'Cold Pressed Orange Juice', status: 'pending' },
  { id: 'pr-2', shopName: 'Green Valley Mart', productName: 'Alphonso Mangoes', status: 'approved' },
];

export const MOCK_ADMIN_DISPATCH_ORDERS = [
  { id: 'ORD-1041', shopName: 'Green Valley Mart', customer: 'Ananya Deshmukh', pincode: '411001', rider: 'Unassigned', status: 'packed' },
  { id: 'ORD-1040', shopName: 'FreshBasket Hub', customer: 'Karan Mehta', pincode: '411001', rider: 'Rohan Verma', status: 'rejected' },
];

export const MOCK_SALES_REPORTS = [
  { id: 'sr-1', shopName: 'Green Valley Mart', ordersCount: 48, grossSales: 24800, platformMargin: 2480, shopkeeperNet: 19840 },
  { id: 'sr-2', shopName: 'Marine Mart', ordersCount: 31, grossSales: 15900, platformMargin: 1590, shopkeeperNet: 12720 },
];

export const MOCK_SHOPKEEPER_CATALOG = [
  { id: 'sc-1', name: 'Organic Farm Milk', category: 'Dairy & Bakery', mrp: 72, access: 'approved' },
  { id: 'sc-2', name: 'Fresh Shimla Apples', category: 'Fruits & Veg', mrp: 180, access: 'approved' },
  { id: 'sc-3', name: 'Cold Pressed Orange Juice', category: 'Beverages', mrp: 110, access: 'pending' },
];

export const MOCK_SHOPKEEPER_INVENTORY = [
  { id: 'si-1', name: 'Organic Farm Milk', price: 64, discount: 11, stock: 24, status: 'in_stock' },
  { id: 'si-2', name: 'Fresh Shimla Apples', price: 149, discount: 17, stock: 4, status: 'low_stock' },
  { id: 'si-3', name: 'Basmati Rice Premium', price: 499, discount: 11, stock: 15, status: 'in_stock' },
];

export const MOCK_SHOP_ORDERS = [
  { id: 'ORD-1041', customer: 'Ananya Deshmukh', items: 4, total: 428, status: 'placed' },
  { id: 'ORD-1040', customer: 'Karan Mehta', items: 2, total: 213, status: 'accepted' },
  { id: 'ORD-1039', customer: 'Meera Iyer', items: 6, total: 785, status: 'packed' },
];

export const MOCK_SHOP_REPORTS = [
  { id: 'shr-1', date: '2026-12-11', orders: 14, revenue: 7420, topItem: 'Organic Farm Milk' },
  { id: 'shr-2', date: '2026-12-10', orders: 19, revenue: 9850, topItem: 'Basmati Rice Premium' },
];

export const MOCK_DELIVERY_ORDERS = [
  {
    id: 'ORD-1039',
    pickupShop: 'Green Valley Mart',
    customerAddress: 'Flat 402, Baner Road, Pune (411001)',
    payout: 45,
    status: 'packed',
  },
  {
    id: 'ORD-1036',
    pickupShop: 'City Fresh Store',
    customerAddress: '18 MG Road, Camp, Pune (411001)',
    payout: 55,
    status: 'out_for_delivery',
  },
];

export const MOCK_DELIVERY_EARNINGS = [
  { id: 'de-1', orderId: 'ORD-1035', date: '2026-12-09', route: 'FreshBasket Hub → Baner', earning: 50, status: 'completed' },
  { id: 'de-2', orderId: 'ORD-1032', date: '2026-12-08', route: 'Green Valley Mart → Aundh', earning: 65, status: 'completed' },
];
