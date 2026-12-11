import PageHeader from '../../components/common/PageHeader';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import { MOCK_DELIVERY_EARNINGS } from '../../data/mockData';

const EARNINGS_COLUMNS = [
  { key: 'orderId', header: 'Order ID', sortable: true },
  { key: 'date', header: 'Date', sortable: true },
  { key: 'route', header: 'Route' },
  { key: 'earning', header: 'Earning (₹)', align: 'right', sortable: true },
  {
    key: 'status',
    header: 'Status',
    render: (row) => <StatusBadge status={row.status} />,
  },
];

function CompletedEarningsPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Completed Orders & Earnings"
        subtitle="Review your completed deliveries and payout breakdown."
      />

      <DataTable
        columns={EARNINGS_COLUMNS}
        data={MOCK_DELIVERY_EARNINGS}
        ariaLabel="Completed deliveries and earnings"
      />
    </div>
  );
}

export default CompletedEarningsPage;
