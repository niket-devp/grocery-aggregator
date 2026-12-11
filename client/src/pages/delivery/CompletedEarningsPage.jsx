import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';

function CompletedEarningsPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Completed Orders & Earnings"
        subtitle="Review your completed deliveries and payout breakdown."
      />

      <Card title="Earnings History">
        <p className="text-muted">Completed delivery payouts will display here.</p>
      </Card>
    </div>
  );
}

export default CompletedEarningsPage;
