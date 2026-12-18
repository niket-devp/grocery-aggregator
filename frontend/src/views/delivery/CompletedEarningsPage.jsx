'use client';

import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import BarChart from '../../components/common/BarChart';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Notification from '../../components/common/Notification';
import { ChartIcon, CheckCircleIcon, PercentIcon, TruckIcon } from '../../components/common/Icons';
import { useDelivery } from '../../context/DeliveryContext';

const EARNINGS_COLUMNS = [
  { key: 'id', header: 'Order ID', sortable: true },
  { key: 'date', header: 'Date', sortable: true },
  { key: 'route', header: 'Route' },
  { key: 'baseFee', header: 'Base (₹)', align: 'right' },
  { key: 'distanceBonus', header: 'Incentive (₹)', align: 'right' },
  { key: 'tip', header: 'Tip (₹)', align: 'right' },
  { key: 'earning', header: 'Earning (₹)', align: 'right', sortable: true },
  {
    key: 'status',
    header: 'Status',
    render: (row) => <StatusBadge status={row.status} />,
  },
];

function CompletedEarningsPage() {
  const { completedOrders, earningsSummary, fetchDeliveryEarnings } = useDelivery();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [filteredReport, setFilteredReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [dateError, setDateError] = useState('');

  const handleApplyFilter = async (event) => {
    event.preventDefault();
    if (fromDate && toDate && fromDate > toDate) {
      setDateError('From Date cannot be later than To Date.');
      return;
    }
    setDateError('');
    setLoading(true);
    try {
      const res = await fetchDeliveryEarnings({ from: fromDate, to: toDate });
      if (res?.ok && res.report) {
        setFilteredReport(res.report);
      } else if (res?.error) {
        setDateError(res.error);
      }
    } finally {
      setLoading(false);
    }
  };

  const displayedOrders = filteredReport ? filteredReport.deliveries : completedOrders;
  const displayTotalEarnings = Number(
    filteredReport ? filteredReport.totalEarnings : earningsSummary.totalEarnings || 0
  );
  const displayTips = Number(
    filteredReport ? filteredReport.totalTips : earningsSummary.tipTotal || 0
  );
  const displayCompletedCount = Number(
    filteredReport ? filteredReport.completedCount : earningsSummary.completedCount || 0
  );
  const displayAvg =
    displayCompletedCount > 0 ? Number((displayTotalEarnings / displayCompletedCount).toFixed(2)) : 0;

  const chartData = displayedOrders
    .slice(0, 6)
    .reverse()
    .map((order) => ({
      label: order.id,
      value: order.earning,
      color: 'var(--color-delivery)',
    }));

  return (
    <div className="stack-lg">
      <PageHeader
        title="Earnings Dashboard"
        subtitle="Track simulated delivery payouts, distance incentives, and customer tips."
      />

      <Card>
        <form className="row-wrap" style={{ alignItems: 'flex-end' }} onSubmit={handleApplyFilter}>
          <Input
            id="dp-earnings-from"
            label="From Date"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <Input
            id="dp-earnings-to"
            label="To Date"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
          <Button type="submit" disabled={loading}>
            {loading ? 'Loading...' : 'Apply Filter'}
          </Button>
          {filteredReport && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setFromDate('');
                setToDate('');
                setFilteredReport(null);
              }}
            >
              Reset
            </Button>
          )}
        </form>
        {dateError && (
          <Notification
            variant="warning"
            message={dateError}
            onDismiss={() => setDateError('')}
          />
        )}
      </Card>

      <div className="grid grid-4">
        <StatCard
          label="Total Earnings"
          value={`₹${displayTotalEarnings.toFixed(2)}`}
          hint={`${displayCompletedCount} completed deliveries`}
          icon={<ChartIcon size={16} />}
        />
        <StatCard
          label="Base Delivery Fees"
          value={`₹${earningsSummary.baseTotal.toFixed(2)}`}
          hint="Standard drop-off payouts"
          icon={<TruckIcon size={16} />}
        />
        <StatCard
          label="Distance Incentives"
          value={`₹${earningsSummary.bonusTotal.toFixed(2)}`}
          hint="Route distance bonus"
          icon={<PercentIcon size={16} />}
        />
        <StatCard
          label="Customer Tips"
          value={`₹${displayTips.toFixed(2)}`}
          hint={`Avg ₹${displayAvg} / order`}
          icon={<CheckCircleIcon size={16} />}
        />
      </div>

      <Card title="Payouts Per Delivery" subtitle="Simulated payout breakdown for completed orders.">
        <BarChart
          data={chartData}
          valueFormatter={(v) => `₹${v}`}
          ariaLabel="Delivery earnings chart"
        />
      </Card>

      <DataTable
        columns={EARNINGS_COLUMNS}
        data={displayedOrders}
        ariaLabel="Completed deliveries and earnings"
      />
    </div>
  );
}

export default CompletedEarningsPage;
