'use client';

import PageHeader from '../../components/common/PageHeader';
import StatCard from '../../components/common/StatCard';
import Card from '../../components/common/Card';
import BarChart from '../../components/common/BarChart';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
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
  const { completedOrders, earningsSummary } = useDelivery();

  const chartData = completedOrders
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

      <div className="grid grid-4">
        <StatCard
          label="Total Earnings"
          value={`₹${earningsSummary.totalEarnings.toFixed(2)}`}
          hint={`${earningsSummary.completedCount} completed deliveries`}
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
          value={`₹${earningsSummary.tipTotal.toFixed(2)}`}
          hint={`Avg ₹${earningsSummary.avgPerDelivery} / order`}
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
        data={completedOrders}
        ariaLabel="Completed deliveries and earnings"
      />
    </div>
  );
}

export default CompletedEarningsPage;
