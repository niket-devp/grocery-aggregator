'use client';

import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import BarChart from '../../components/common/BarChart';
import Notification from '../../components/common/Notification';
import Button from '../../components/common/Button';
import { ChartIcon, ClipboardListIcon, LayersIcon, PackageIcon } from '../../components/common/Icons';
import { useShopkeeper } from '../../context/ShopkeeperContext';
import { useShopkeeperAccess } from '../../context/ShopAccessContext';

function ShopkeeperDashboardPage() {
  const { myProducts, orders, salesHistory, shopProfile, shopNotifications = [], shopLoading, shopError } =
    useShopkeeper();
  const shopAccess = useShopkeeperAccess();
  const adminAlerts = [
    ...(shopAccess?.shopStockAlerts || []),
    ...shopNotifications.filter((n) => !n.read),
  ];

  const incomingCount = orders.filter((o) => o.status === 'placed').length;
  const toPackCount = orders.filter((o) => o.status === 'accepted').length;
  const lowStockItems = myProducts.filter((p) => p.stock <= p.threshold);
  const totalRevenue = salesHistory.reduce((sum, row) => sum + row.revenue, 0);

  const chartData = [...salesHistory]
    .reverse()
    .map((entry) => ({
      label: entry.date,
      value: entry.revenue,
      color: 'var(--color-shopkeeper)',
    }));

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shopkeeper Dashboard"
        subtitle={`${shopProfile.shopName} • Monitor incoming orders, packing queue, stock alerts, and revenue.`}
        actions={
          <div className="row-wrap">
            <Link href="/shopkeeper/orders">
              <Button variant="outline" size="sm">
                Order Queue
              </Button>
            </Link>
            <Link href="/shopkeeper/packing">
              <Button size="sm">Pack Orders</Button>
            </Link>
          </div>
        }
      />

      {shopError && <Notification variant="danger" message={shopError} />}
      {shopLoading && (
        <p className="text-muted" role="status">
          Syncing shop data...
        </p>
      )}

      <div className="grid grid-4">
        <StatCard
          label="Incoming Orders"
          value={`${incomingCount}`}
          hint="Awaiting accept / reject"
          icon={<ClipboardListIcon size={16} />}
        />
        <StatCard
          label="Orders to Pack"
          value={`${toPackCount}`}
          hint="Accepted orders"
          icon={<LayersIcon size={16} />}
        />
        <StatCard
          label="Active Products"
          value={`${myProducts.length}`}
          hint={`${lowStockItems.length} low-stock`}
          icon={<PackageIcon size={16} />}
        />
        <StatCard
          label="Recent Revenue"
          value={`₹${totalRevenue.toLocaleString('en-IN')}`}
          hint="Last 3 days"
          icon={<ChartIcon size={16} />}
        />
      </div>

      <div className="grid grid-2">
        <Card title="Daily Sales Revenue" subtitle="Store revenue trend across recent days.">
          <BarChart
            data={chartData}
            valueFormatter={(v) => `₹${v.toLocaleString('en-IN')}`}
            ariaLabel="Shopkeeper daily revenue chart"
          />
        </Card>

        <Card title="Low-Stock Warnings & Admin Alerts" subtitle="Admin alerts and items at or below minimum threshold.">
          {adminAlerts.length > 0 || lowStockItems.length > 0 ? (
            <div className="stack-sm">
              {adminAlerts.map((alert) => (
                <Notification
                  key={alert.id}
                  variant={alert.status === 'out_of_stock' ? 'danger' : 'warning'}
                  title={alert.title}
                  message={alert.message}
                  action={
                    <Link href="/shopkeeper/notifications">
                      <Button size="sm" variant="outline">
                        View Alert
                      </Button>
                    </Link>
                  }
                />
              ))}
              {lowStockItems.map((item) => (
                <Notification
                  key={item.id}
                  variant={item.stock <= 0 ? 'danger' : 'warning'}
                  title={item.name}
                  message={`Only ${item.stock} units left (min ${item.threshold}).`}
                  action={
                    <Link href="/shopkeeper/inventory">
                      <Button size="sm" variant="secondary">
                        Update Stock
                      </Button>
                    </Link>
                  }
                />
              ))}
            </div>
          ) : (
            <p className="text-muted">All store items are well stocked.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

export default ShopkeeperDashboardPage;
