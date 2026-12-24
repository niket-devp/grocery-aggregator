'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { getAccessToken } from '../../apiService/apiClient';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Notification from '../../components/common/Notification';
import BarChart from '../../components/common/BarChart';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import { BellIcon, ChartIcon, PackageIcon, StoreIcon } from '../../components/common/Icons';
import { useAdmin } from '../../context/AdminContext';
import { useShopAccess } from '../../context/ShopAccessContext';

function AdminDashboardPage() {
  const {
    products,
    lowStockAlerts,
    dismissLowStockAlert,
    orders,
    salesEntries,
    adminLoading,
    adminError,
  } = useAdmin();
  const { shopRequests, refreshAdminShopkeepers } = useShopAccess();

  useEffect(() => {
    if (getAccessToken('admin')) {
      refreshAdminShopkeepers();
    }
  }, [refreshAdminShopkeepers]);

  const activeShops = shopRequests.filter((s) => s.status === 'active').length;
  const pendingDispatch = orders.filter(
    (o) => o.deliveryPartner === 'Unassigned' || o.status === 'rejected'
  ).length;
  const totalSales = salesEntries.reduce((sum, entry) => sum + entry.grossSales, 0);

  const salesByShopMap = new Map();
  salesEntries.forEach((entry) => {
    salesByShopMap.set(
      entry.shopName,
      (salesByShopMap.get(entry.shopName) || 0) + entry.grossSales
    );
  });
  const salesChartData = Array.from(salesByShopMap.entries()).map(([label, value]) => ({
    label,
    value,
  }));

  const statusCounts = orders.reduce((acc, order) => {
    const key = order.status.replace(/_/g, ' ');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
  const orderChartData = Object.entries(statusCounts).map(([label, value]) => ({
    label,
    value,
    color: 'var(--color-primary)',
  }));

  return (
    <div className="stack-lg">
      <PageHeader
        title="Admin Dashboard"
        subtitle="Platform overview, sales charts, active order queues, and low-stock notifications."
        actions={
          <div className="row-wrap">
            <Link href="/admin/orders">
              <Button variant="outline" size="sm">
                Manage Orders
              </Button>
            </Link>
            <Link href="/admin/reports">
              <Button size="sm">Sales Reports</Button>
            </Link>
          </div>
        }
      />

      {adminError && <Notification variant="danger" message={adminError} />}
      {adminLoading && (
        <p className="text-muted" role="status">
          Syncing live platform data...
        </p>
      )}

      <div className="grid grid-4">
        <StatCard
          label="Active Shopkeepers"
          value={`${activeShops}`}
          hint={`${shopRequests.length} total registered`}
          icon={<StoreIcon size={16} />}
        />
        <StatCard
          label="Master Products"
          value={`${products.length}`}
          hint="Common grocery catalog"
          icon={<PackageIcon size={16} />}
        />
        <StatCard
          label="Low-Stock Alerts"
          value={`${lowStockAlerts.length}`}
          hint="Shop inventory below threshold"
          icon={<BellIcon size={16} />}
        />
        <StatCard
          label="Gross Sales"
          value={`₹${totalSales.toLocaleString('en-IN')}`}
          hint={`${pendingDispatch} orders need attention`}
          icon={<ChartIcon size={16} />}
        />
      </div>

      <div className="grid grid-2">
        <Card title="Shopkeeper Gross Sales" subtitle="Aggregated revenue per shopkeeper.">
          <BarChart
            data={salesChartData}
            valueFormatter={(v) => `₹${v.toLocaleString('en-IN')}`}
            ariaLabel="Shopkeeper gross sales chart"
          />
        </Card>

        <Card title="Order Status Distribution" subtitle="Current breakdown across active orders.">
          <BarChart
            data={orderChartData}
            valueFormatter={(v) => `${v} orders`}
            ariaLabel="Order status distribution chart"
          />
        </Card>
      </div>

      <Card
        title="Low-Stock Notification Center"
        subtitle="Alerts generated when any shopkeeper's stock drops to or below threshold."
      >
        {lowStockAlerts.length > 0 ? (
          <div className="stack-sm">
            {lowStockAlerts.map((alert) => (
              <Notification
                key={alert.id}
                variant={alert.variant}
                title={alert.title}
                message={alert.message}
                onDismiss={() => dismissLowStockAlert(alert.id)}
                action={
                  <Link href="/admin/notifications">
                    <Button size="sm" variant="secondary">
                      Inspect
                    </Button>
                  </Link>
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon="✅"
            title="All stock levels healthy"
            description="No active low-stock notifications."
          />
        )}
      </Card>
    </div>
  );
}

export default AdminDashboardPage;
