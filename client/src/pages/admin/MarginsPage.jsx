import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import { calculateMarginSplit, useAdmin } from '../../context/AdminContext';

function MarginsPage() {
  const { margins, updateMargins, orders } = useAdmin();

  const [platformPercent, setPlatformPercent] = useState(String(margins.platformPercent));
  const [shopkeeperPercent, setShopkeeperPercent] = useState(String(margins.shopkeeperPercent));
  const [deliveryPercent, setDeliveryPercent] = useState(String(margins.deliveryPercent));
  const [sampleAmount, setSampleAmount] = useState('1000');
  const [feedback, setFeedback] = useState(null);

  const previewMargins = {
    platformPercent: Number(platformPercent) || 0,
    shopkeeperPercent: Number(shopkeeperPercent) || 0,
    deliveryPercent: Number(deliveryPercent) || 0,
  };
  const previewSplit = calculateMarginSplit(sampleAmount, previewMargins);

  const handleSave = (event) => {
    event.preventDefault();
    const result = updateMargins({
      platformPercent,
      shopkeeperPercent,
      deliveryPercent,
    });
    if (result.ok) {
      setFeedback({ variant: 'success', text: 'Commission percentages updated.' });
    } else {
      setFeedback({ variant: 'danger', text: result.error });
    }
  };

  const orderSplitRows = orders.map((order) => {
    const split = calculateMarginSplit(order.total, margins);
    return {
      id: order.id,
      shopName: order.shopName,
      total: order.total,
      platformAmount: split.platformAmount,
      shopkeeperAmount: split.shopkeeperAmount,
      deliveryAmount: split.deliveryAmount,
    };
  });

  const splitColumns = [
    { key: 'id', header: 'Order ID' },
    { key: 'shopName', header: 'Shopkeeper' },
    { key: 'total', header: 'Order Total (₹)', align: 'right' },
    { key: 'shopkeeperAmount', header: 'Shopkeeper (₹)', align: 'right' },
    { key: 'deliveryAmount', header: 'Delivery (₹)', align: 'right' },
    { key: 'platformAmount', header: 'Platform (₹)', align: 'right' },
  ];

  return (
    <div className="stack-lg">
      <PageHeader
        title="Margin Configuration"
        subtitle="Configure commission percentages and preview shopkeeper, delivery, and platform payouts."
      />

      {feedback && (
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <Card
        title="Commission & Margin Rules"
        subtitle="Percentages must total 100%."
      >
        <form className="grid grid-3" onSubmit={handleSave}>
          <Input
            id="platform-margin"
            label="Platform Margin (%)"
            type="number"
            value={platformPercent}
            onChange={(e) => setPlatformPercent(e.target.value)}
          />
          <Input
            id="shopkeeper-margin"
            label="Shopkeeper Share (%)"
            type="number"
            value={shopkeeperPercent}
            onChange={(e) => setShopkeeperPercent(e.target.value)}
          />
          <Input
            id="delivery-margin"
            label="Delivery Partner Share (%)"
            type="number"
            value={deliveryPercent}
            onChange={(e) => setDeliveryPercent(e.target.value)}
          />
          <div>
            <Button type="submit">Save Margins</Button>
          </div>
        </form>
      </Card>

      <Card title="Live Payout Calculator" subtitle="Test commission amounts on any sample order total.">
        <div className="stack-md">
          <Input
            id="margin-sample-amount"
            label="Sample Order Amount (₹)"
            type="number"
            value={sampleAmount}
            onChange={(e) => setSampleAmount(e.target.value)}
          />
          <div className="grid grid-3">
            <StatCard
              label="Shopkeeper Amount"
              value={`₹${previewSplit.shopkeeperAmount.toFixed(2)}`}
              hint={`${previewMargins.shopkeeperPercent}% share`}
            />
            <StatCard
              label="Delivery Partner Amount"
              value={`₹${previewSplit.deliveryAmount.toFixed(2)}`}
              hint={`${previewMargins.deliveryPercent}% share`}
            />
            <StatCard
              label="Platform Amount"
              value={`₹${previewSplit.platformAmount.toFixed(2)}`}
              hint={`${previewMargins.platformPercent}% share`}
            />
          </div>
        </div>
      </Card>

      <Card title="Applied Commission Breakdown on Current Orders">
        <DataTable
          columns={splitColumns}
          data={orderSplitRows}
          ariaLabel="Order commission split table"
        />
      </Card>
    </div>
  );
}

export default MarginsPage;
