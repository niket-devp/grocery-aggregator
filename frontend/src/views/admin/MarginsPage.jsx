'use client';

import { useEffect, useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Dropdown from '../../components/common/Dropdown';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import StatCard from '../../components/common/StatCard';
import DataTable from '../../components/common/DataTable';
import { ADMIN_CATEGORY_OPTIONS } from '../../constants/categories';
import { calculateMarginSplit, useAdmin } from '../../context/AdminContext';

function MarginsPage() {
  const {
    margins,
    updateMargins,
    categoryMargins,
    updateCategoryMargin,
    orders,
    categoryOptions = ADMIN_CATEGORY_OPTIONS,
  } = useAdmin();

  const calculatorScopeOptions = [
    { label: 'Global Default Rule', value: 'global' },
    ...categoryOptions,
  ];

  const [platformPercent, setPlatformPercent] = useState(String(margins.platformPercent));
  const [shopkeeperPercent, setShopkeeperPercent] = useState(
    String(margins.shopkeeperPercent)
  );
  const [deliveryPercent, setDeliveryPercent] = useState(String(margins.deliveryPercent));

  const initialCat = categoryOptions[0]?.value || ADMIN_CATEGORY_OPTIONS[0].value;
  const initialCatRule = categoryMargins[initialCat] || margins;
  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  const [catPlatformPercent, setCatPlatformPercent] = useState(
    String(initialCatRule.platformPercent)
  );
  const [catShopkeeperPercent, setCatShopkeeperPercent] = useState(
    String(initialCatRule.shopkeeperPercent)
  );
  const [catDeliveryPercent, setCatDeliveryPercent] = useState(
    String(initialCatRule.deliveryPercent)
  );

  const [calcScope, setCalcScope] = useState('global');
  const [sampleAmount, setSampleAmount] = useState('1000');
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setPlatformPercent(String(margins.platformPercent));
    setShopkeeperPercent(String(margins.shopkeeperPercent));
    setDeliveryPercent(String(margins.deliveryPercent));
  }, [margins]);

  useEffect(() => {
    const rule = categoryMargins[selectedCategory] || margins;
    setCatPlatformPercent(String(rule.platformPercent));
    setCatShopkeeperPercent(String(rule.shopkeeperPercent));
    setCatDeliveryPercent(String(rule.deliveryPercent));
  }, [selectedCategory, categoryMargins, margins]);

  const previewMargins =
    calcScope === 'global'
      ? {
          platformPercent: Number(platformPercent) || 0,
          shopkeeperPercent: Number(shopkeeperPercent) || 0,
          deliveryPercent: Number(deliveryPercent) || 0,
        }
      : categoryMargins[calcScope] || margins;
  const previewSplit = calculateMarginSplit(sampleAmount, previewMargins);

  const handleCategoryChange = (nextCat) => {
    setSelectedCategory(nextCat);
    const rule = categoryMargins[nextCat] || margins;
    setCatPlatformPercent(String(rule.platformPercent));
    setCatShopkeeperPercent(String(rule.shopkeeperPercent));
    setCatDeliveryPercent(String(rule.deliveryPercent));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    const result = await updateMargins({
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

  const handleSaveCategoryMargin = async (event) => {
    event.preventDefault();
    const result = await updateCategoryMargin({
      category: selectedCategory,
      platformPercent: catPlatformPercent,
      shopkeeperPercent: catShopkeeperPercent,
      deliveryPercent: catDeliveryPercent,
    });
    if (result.ok) {
      setFeedback({
        variant: 'success',
        text: `Updated category margin for ${selectedCategory}.`,
      });
    } else {
      setFeedback({ variant: 'danger', text: result.error });
    }
  };

  const categoryRows = categoryOptions.map((opt) => {
    const rule = categoryMargins[opt.value] || margins;
    return {
      category: opt.value,
      platformPercent: rule.platformPercent,
      shopkeeperPercent: rule.shopkeeperPercent,
      deliveryPercent: rule.deliveryPercent,
    };
  });

  const categoryColumns = [
    { key: 'category', header: 'Category', sortable: true },
    { key: 'platformPercent', header: 'Platform (%)', align: 'right' },
    { key: 'shopkeeperPercent', header: 'Shopkeeper (%)', align: 'right' },
    { key: 'deliveryPercent', header: 'Delivery (%)', align: 'right' },
    {
      key: 'action',
      header: 'Configure',
      align: 'right',
      render: (row) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => handleCategoryChange(row.category)}
        >
          Configure
        </Button>
      ),
    },
  ];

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
        subtitle="Configure global and category-wise commission percentages and preview shopkeeper, delivery, and platform payouts."
      />

      {feedback && (
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <Card title="Global Commission & Margin Rules" subtitle="Percentages must total 100%.">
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

      <Card
        title="Category-Wise Commission Rules"
        subtitle="Override platform, shopkeeper, and delivery splits per grocery category (total 100%)."
      >
        <div className="stack-md">
          <form className="grid grid-4" onSubmit={handleSaveCategoryMargin}>
            <Dropdown
              id="margin-category-select"
              label="Category"
              options={categoryOptions}
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
            />
            <Input
              id="cat-platform-margin"
              label="Category Platform (%)"
              type="number"
              value={catPlatformPercent}
              onChange={(e) => setCatPlatformPercent(e.target.value)}
            />
            <Input
              id="cat-shopkeeper-margin"
              label="Category Shopkeeper (%)"
              type="number"
              value={catShopkeeperPercent}
              onChange={(e) => setCatShopkeeperPercent(e.target.value)}
            />
            <Input
              id="cat-delivery-margin"
              label="Category Delivery (%)"
              type="number"
              value={catDeliveryPercent}
              onChange={(e) => setCatDeliveryPercent(e.target.value)}
            />
            <div>
              <Button type="submit">Save Category Margin</Button>
            </div>
          </form>

          <DataTable
            columns={categoryColumns}
            data={categoryRows}
            rowKey="category"
            ariaLabel="Category margin rules table"
          />
        </div>
      </Card>

      <Card
        title="Live Payout Calculator"
        subtitle="Test commission amounts using global default or category-specific margin rules."
      >
        <div className="stack-md">
          <div className="grid grid-2">
            <Dropdown
              id="margin-calc-scope"
              label="Margin Rule Scope"
              options={calculatorScopeOptions}
              value={calcScope}
              onChange={(e) => setCalcScope(e.target.value)}
            />
            <Input
              id="margin-sample-amount"
              label="Sample Order Amount (₹)"
              type="number"
              value={sampleAmount}
              onChange={(e) => setSampleAmount(e.target.value)}
            />
          </div>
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
