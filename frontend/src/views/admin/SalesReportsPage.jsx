'use client';

import { useEffect, useMemo, useState } from 'react';
import { getAccessToken } from '../../apiService/apiClient';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Dropdown from '../../components/common/Dropdown';
import Button from '../../components/common/Button';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import BarChart from '../../components/common/BarChart';
import Notification from '../../components/common/Notification';
import { calculateMarginSplit, useAdmin } from '../../context/AdminContext';

function SalesReportsPage() {
  const { salesEntries, margins, revenueReport = [], fetchRevenueReport } = useAdmin();

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [shopFilter, setShopFilter] = useState('');
  const isInvalidRange = Boolean(fromDate && toDate && fromDate > toDate);
  const isBackendMode = typeof window !== 'undefined' && Boolean(getAccessToken('admin'));

  const shopOptions = useMemo(() => {
    const names = new Map();
    salesEntries.forEach((entry) => {
      if (entry.shopName) {
        names.set(entry.shopName, {
          label: entry.shopName,
          value: entry.shopName,
          shopId: entry.shopId || '',
        });
      }
    });
    revenueReport.forEach((row) => {
      if (row.shopName && !names.has(row.shopName)) {
        names.set(row.shopName, {
          label: row.shopName,
          value: row.shopName,
          shopId: row.shopId || '',
        });
      }
    });
    return Array.from(names.values());
  }, [salesEntries, revenueReport]);

  useEffect(() => {
    if (!isBackendMode || isInvalidRange) return;
    const matchedShop = shopOptions.find((opt) => opt.value === shopFilter);
    fetchRevenueReport({
      from: fromDate,
      to: toDate,
      shopId: matchedShop?.shopId || '',
    });
  }, [isBackendMode, isInvalidRange, fromDate, toDate, shopFilter, fetchRevenueReport]);

  const filteredEntries = useMemo(() => {
    return salesEntries.filter((entry) => {
      const afterFrom = !fromDate || entry.date >= fromDate;
      const beforeTo = !toDate || entry.date <= toDate;
      const matchesShop = !shopFilter || entry.shopName === shopFilter;
      return afterFrom && beforeTo && matchesShop;
    });
  }, [salesEntries, fromDate, toDate, shopFilter]);

  const aggregatedByShop = useMemo(() => {
    if (isBackendMode && revenueReport.length > 0) {
      return revenueReport
        .filter((row) => !shopFilter || row.shopName === shopFilter)
        .map((row) => ({
          id: row.shopId || row.shopName,
          shopName: row.shopName,
          ordersCount: Number(row.totalOrders || 0),
          grossSales: Number(row.grossSales || 0),
          platformMargin: Number(row.platformCommission || 0),
          deliveryMargin: Number(row.deliveryEarnings || 0),
          shopkeeperNet: Number(row.shopkeeperEarnings || 0),
        }));
    }

    const byShop = new Map();
    filteredEntries.forEach((entry) => {
      const prev = byShop.get(entry.shopName) || {
        id: entry.shopName,
        shopName: entry.shopName,
        ordersCount: 0,
        grossSales: 0,
      };
      byShop.set(entry.shopName, {
        ...prev,
        ordersCount: prev.ordersCount + entry.ordersCount,
        grossSales: prev.grossSales + entry.grossSales,
      });
    });

    return Array.from(byShop.values()).map((row) => {
      const split = calculateMarginSplit(row.grossSales, margins);
      return {
        ...row,
        platformMargin: split.platformAmount,
        deliveryMargin: split.deliveryAmount,
        shopkeeperNet: split.shopkeeperAmount,
      };
    });
  }, [isBackendMode, revenueReport, shopFilter, filteredEntries, margins]);

  const totals = useMemo(() => {
    return aggregatedByShop.reduce(
      (acc, row) => ({
        ordersCount: acc.ordersCount + row.ordersCount,
        grossSales: acc.grossSales + row.grossSales,
        platformMargin: acc.platformMargin + row.platformMargin,
        shopkeeperNet: acc.shopkeeperNet + row.shopkeeperNet,
      }),
      { ordersCount: 0, grossSales: 0, platformMargin: 0, shopkeeperNet: 0 }
    );
  }, [aggregatedByShop]);

  const chartData = aggregatedByShop.map((row) => ({
    label: row.shopName,
    value: row.grossSales,
  }));

  const reportColumns = [
    { key: 'shopName', header: 'Shopkeeper', sortable: true },
    { key: 'ordersCount', header: 'Orders', align: 'right', sortable: true },
    { key: 'grossSales', header: 'Gross Sales (₹)', align: 'right', sortable: true },
    { key: 'shopkeeperNet', header: 'Shopkeeper Payout (₹)', align: 'right' },
    { key: 'deliveryMargin', header: 'Delivery Share (₹)', align: 'right' },
    { key: 'platformMargin', header: 'Platform Margin (₹)', align: 'right' },
  ];

  const handleReset = () => {
    setFromDate('');
    setToDate('');
    setShopFilter('');
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Shopkeeper Sales Reports"
        subtitle="Filter shopkeeper sales by date range and review commission payouts."
      />

      <Card title="Date-Wise & Shopkeeper Filters">
        <div className="stack-sm">
          {isInvalidRange && (
            <Notification
              variant="warning"
              message="From date cannot be later than To date."
            />
          )}
          <div className="grid grid-4">
          <Input
            id="report-from"
            label="From Date"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <Input
            id="report-to"
            label="To Date"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
          <Dropdown
            id="report-shop-filter"
            label="Shopkeeper"
            placeholder="All Shopkeepers"
            options={shopOptions}
            value={shopFilter}
            onChange={(e) => setShopFilter(e.target.value)}
          />
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={handleReset}>
              Reset Filters
            </Button>
          </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-4">
        <StatCard label="Total Orders" value={`${totals.ordersCount}`} hint="In selected range" />
        <StatCard
          label="Gross Sales"
          value={`₹${totals.grossSales.toLocaleString('en-IN')}`}
          hint="Combined revenue"
        />
        <StatCard
          label="Shopkeeper Payout"
          value={`₹${totals.shopkeeperNet.toLocaleString('en-IN')}`}
          hint={`${margins.shopkeeperPercent}% share`}
        />
        <StatCard
          label="Platform Commission"
          value={`₹${totals.platformMargin.toLocaleString('en-IN')}`}
          hint={`${margins.platformPercent}% share`}
        />
      </div>

      <Card title="Filtered Sales Chart">
        <BarChart
          data={chartData}
          valueFormatter={(v) => `₹${v.toLocaleString('en-IN')}`}
          ariaLabel="Filtered shopkeeper sales chart"
        />
      </Card>

      <DataTable
        columns={reportColumns}
        data={aggregatedByShop}
        ariaLabel="Shopkeeper sales report"
      />
    </div>
  );
}

export default SalesReportsPage;
