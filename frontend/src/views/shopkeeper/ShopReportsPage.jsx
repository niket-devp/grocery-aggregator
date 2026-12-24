'use client';

import { useEffect, useMemo, useState } from 'react';
import { getAccessToken } from '../../apiService/apiClient';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import BarChart from '../../components/common/BarChart';
import Notification from '../../components/common/Notification';
import { useShopkeeper } from '../../context/ShopkeeperContext';

const SHOP_REPORT_COLUMNS = [
  { key: 'date', header: 'Date', sortable: true },
  { key: 'orders', header: 'Orders', align: 'right', sortable: true },
  { key: 'revenue', header: 'Revenue (₹)', align: 'right', sortable: true },
  { key: 'topItem', header: 'Top Product' },
];

function ShopReportsPage() {
  const { salesHistory, fetchSalesReport } = useShopkeeper();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const isInvalidRange = Boolean(fromDate && toDate && fromDate > toDate);
  const isBackendMode = typeof window !== 'undefined' && Boolean(getAccessToken('shopkeeper'));

  useEffect(() => {
    if (!isBackendMode || isInvalidRange) return;
    fetchSalesReport({ from: fromDate, to: toDate });
  }, [isBackendMode, isInvalidRange, fromDate, toDate, fetchSalesReport]);

  const filtered = useMemo(() => {
    return salesHistory.filter((row) => {
      const afterFrom = !fromDate || row.date >= fromDate;
      const beforeTo = !toDate || row.date <= toDate;
      return afterFrom && beforeTo;
    });
  }, [salesHistory, fromDate, toDate]);

  const totalOrders = filtered.reduce((sum, r) => sum + r.orders, 0);
  const totalRevenue = filtered.reduce((sum, r) => sum + r.revenue, 0);
  const avgOrder = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  const chartData = [...filtered]
    .reverse()
    .map((entry) => ({
      label: entry.date,
      value: entry.revenue,
      color: 'var(--color-shopkeeper)',
    }));

  return (
    <div className="stack-lg">
      <PageHeader
        title="Sales & Order Reports"
        subtitle="Track completed orders, revenue, and top-selling products with date filters."
      />

      <Card title="Filter by Date">
        <div className="stack-sm">
          {isInvalidRange && (
            <Notification
              variant="warning"
              message="From date cannot be later than To date."
            />
          )}
          <div className="grid grid-3">
          <Input
            id="shop-report-from"
            label="From"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <Input
            id="shop-report-to"
            label="To"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <Button
              variant="secondary"
              onClick={() => {
                setFromDate('');
                setToDate('');
              }}
            >
              Reset Filters
            </Button>
          </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-3">
        <StatCard label="Total Orders" value={`${totalOrders}`} hint="Completed orders" />
        <StatCard
          label="Total Revenue"
          value={`₹${totalRevenue.toLocaleString('en-IN')}`}
          hint="In selected range"
        />
        <StatCard label="Avg Order Value" value={`₹${avgOrder}`} hint="Per completed order" />
      </div>

      <Card title="Daily Revenue Chart">
        <BarChart
          data={chartData}
          valueFormatter={(v) => `₹${v.toLocaleString('en-IN')}`}
          ariaLabel="Shopkeeper filtered sales chart"
        />
      </Card>

      <DataTable
        columns={SHOP_REPORT_COLUMNS}
        data={filtered}
        ariaLabel="Shopkeeper sales reports"
      />
    </div>
  );
}

export default ShopReportsPage;
