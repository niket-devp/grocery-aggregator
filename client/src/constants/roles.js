export const ROLES = {
  CUSTOMER: 'customer',
  ADMIN: 'admin',
  SHOPKEEPER: 'shopkeeper',
  DELIVERY: 'delivery',
};

export const ROLE_LINKS = {
  [ROLES.CUSTOMER]: [
    { label: 'Home', to: '/' },
    { label: 'Categories', to: '/categories' },
    { label: 'Products', to: '/products' },
    { label: 'Cart', to: '/cart' },
    { label: 'My Orders', to: '/orders' },
    { label: 'Ratings', to: '/ratings' },
    { label: 'Profile', to: '/profile' },
  ],
  [ROLES.ADMIN]: [
    { label: 'Dashboard', to: '/admin' },
    { label: 'Shopkeepers', to: '/admin/shopkeepers' },
    { label: 'Master Products', to: '/admin/products' },
    { label: 'Stock Monitor', to: '/admin/stock' },
    { label: 'Low-Stock Alerts', to: '/admin/notifications' },
    { label: 'Orders & Dispatch', to: '/admin/orders' },
    { label: 'Order Reassignment', to: '/admin/reassignment' },
    { label: 'Delivery Assignment', to: '/admin/delivery-assignment' },
    { label: 'Margins', to: '/admin/margins' },
    { label: 'Sales Reports', to: '/admin/reports' },
  ],
  [ROLES.SHOPKEEPER]: [
    { label: 'Dashboard', to: '/shopkeeper' },
    { label: 'Shop Onboarding', to: '/shopkeeper/onboarding' },
    { label: 'Common Catalog', to: '/shopkeeper/catalog' },
    { label: 'Inventory & Pricing', to: '/shopkeeper/inventory' },
    { label: 'Orders', to: '/shopkeeper/orders' },
    { label: 'Sales Reports', to: '/shopkeeper/reports' },
  ],
  [ROLES.DELIVERY]: [
    { label: 'Overview', to: '/delivery' },
    { label: 'Assigned Orders', to: '/delivery/orders' },
    { label: 'Completed & Earnings', to: '/delivery/earnings' },
    { label: 'Profile', to: '/delivery/profile' },
  ],
};
