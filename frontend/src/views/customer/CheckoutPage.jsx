'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Dropdown from '../../components/common/Dropdown';
import Button from '../../components/common/Button';
import EmptyState from '../../components/common/EmptyState';
import Notification from '../../components/common/Notification';
import StatusBadge from '../../components/common/StatusBadge';
import { useCustomer } from '../../context/CustomerContext';
import { usePincode } from '../../context/PincodeContext';
import { detectCurrentLocation } from '../../utils/geolocation';

const PAYMENT_OPTIONS = [
  { label: 'Cash on Delivery (COD)', value: 'Cash on Delivery' },
  { label: 'UPI (GPay / PhonePe / Paytm)', value: 'UPI' },
  { label: 'Debit / Credit Card', value: 'Card' },
  { label: 'Net Banking / Bank Account', value: 'Net Banking' },
];

const UPI_APP_OPTIONS = [
  { label: 'Google Pay', value: 'Google Pay' },
  { label: 'PhonePe', value: 'PhonePe' },
  { label: 'Paytm', value: 'Paytm' },
  { label: 'BHIM UPI', value: 'BHIM UPI' },
];

const BANK_OPTIONS = [
  { label: 'HDFC Bank', value: 'HDFC Bank' },
  { label: 'ICICI Bank', value: 'ICICI Bank' },
  { label: 'State Bank of India (SBI)', value: 'SBI' },
  { label: 'Axis Bank', value: 'Axis Bank' },
];

function CheckoutPage() {
  const router = useRouter();
  const { customer, cartItems, shopGroups, cartTotals, placeOrder, validateCouponCode } = useCustomer();
  const { pincode } = usePincode();
  const primaryAddress =
    customer.addresses.find((a) => a.isDefault) || customer.addresses[0] || {};

  const [selectedAddressId, setSelectedAddressId] = useState(primaryAddress.id || '');
  const [fullName, setFullName] = useState(primaryAddress.fullName || customer.name || '');
  const [phone, setPhone] = useState(primaryAddress.phone || customer.phone || '');
  const [street, setStreet] = useState(primaryAddress.street || '');
  const [city, setCity] = useState(primaryAddress.city || '');
  const [deliveryPincode, setDeliveryPincode] = useState(
    pincode || primaryAddress.pincode || ''
  );

  const handleSavedAddressChange = (addrId) => {
    setSelectedAddressId(addrId);
    const matched = customer.addresses.find((a) => a.id === addrId);
    if (!matched) return;
    setFullName(matched.fullName || customer.name || '');
    setPhone(matched.phone || customer.phone || '');
    setStreet(matched.street || '');
    setCity(matched.city || '');
    setDeliveryPincode(matched.pincode || '');
  };

  const [paymentMethod, setPaymentMethod] = useState('Cash on Delivery');
  const [upiId, setUpiId] = useState('');
  const [upiApp, setUpiApp] = useState('Google Pay');

  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [bankName, setBankName] = useState('HDFC Bank');
  const [accountHolder, setAccountHolder] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');

  const [errors, setErrors] = useState({});
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [locNotice, setLocNotice] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponStatus, setCouponStatus] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (!selectedAddressId && primaryAddress.id) {
      setSelectedAddressId(primaryAddress.id);
      setFullName((prev) => prev || primaryAddress.fullName || customer.name || '');
      setPhone((prev) => prev || primaryAddress.phone || customer.phone || '');
      setStreet((prev) => prev || primaryAddress.street || '');
      setCity((prev) => prev || primaryAddress.city || '');
      setDeliveryPincode((prev) => prev || pincode || primaryAddress.pincode || '');
    }
  }, [primaryAddress.id, primaryAddress.fullName, primaryAddress.phone, primaryAddress.street, primaryAddress.city, primaryAddress.pincode, selectedAddressId, customer.name, customer.phone, pincode]);

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) {
      setCouponStatus({ variant: 'warning', message: 'Enter a coupon code first.' });
      return;
    }
    setApplyingCoupon(true);
    setCouponStatus(null);
    try {
      const res = await validateCouponCode(couponInput);
      if (res.ok) {
        setAppliedCoupon({
          code: res.offer?.code || couponInput.trim().toUpperCase(),
          discountAmount: Number(res.discountAmount || 0),
          title: res.offer?.title || 'Promo applied',
        });
        setCouponStatus({
          variant: 'success',
          message: `${res.offer?.code || couponInput.trim().toUpperCase()} applied (₹${Number(res.discountAmount || 0).toFixed(2)} off).`,
        });
      } else {
        setAppliedCoupon(null);
        setCouponStatus({ variant: 'warning', message: res.error || 'Invalid coupon code.' });
      }
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleUseCurrentLocation = async () => {
    setLocNotice('');
    setDetectingLoc(true);
    try {
      const detected = await detectCurrentLocation();
      if (detected.city) setCity(detected.city);
      if (detected.pincode) setDeliveryPincode(detected.pincode);
      if (!street.trim() && detected.suburb) setStreet(detected.suburb);
      const areaLabel = [detected.city, detected.state, detected.country]
        .filter(Boolean)
        .join(', ');
      setLocNotice(
        `Detected ${detected.pincode || 'location'}${areaLabel ? ` (${areaLabel})` : ''}.`
      );
    } catch (err) {
      setErrors((prev) => ({ ...prev, location: err.message }));
    } finally {
      setDetectingLoc(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="stack-lg">
        <PageHeader title="Checkout" subtitle="Add groceries to your cart before checking out." />
        <EmptyState
          icon="🛒"
          title="No items to check out"
          description="Your cart is empty. Browse products and add items first."
          action={
            <Link href="/products">
              <Button>Browse Products</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const handlePlaceOrder = async (event) => {
    event.preventDefault();
    const nextErrors = {};

    if (!fullName.trim()) nextErrors.fullName = 'Full name is required';
    if (!phone.trim() || phone.replace(/\D/g, '').length < 10) {
      nextErrors.phone = 'Enter a valid 10-digit phone number';
    }
    if (!street.trim() || street.trim().length < 5) {
      nextErrors.street = 'Enter complete street address';
    }
    if (!city.trim()) nextErrors.city = 'City is required';
    if (!/^\d{6}$/.test(deliveryPincode.trim())) {
      nextErrors.deliveryPincode = 'Enter a valid 6-digit pincode';
    }

    let paymentSummary = 'Cash on Delivery';

    if (paymentMethod === 'UPI') {
      if (!/^[\w.-]+@[\w.-]+$/.test(upiId.trim())) {
        nextErrors.upiId = 'Enter a valid UPI ID (e.g. name@okaxis)';
      } else {
        paymentSummary = `${upiApp} (${upiId.trim()})`;
      }
    } else if (paymentMethod === 'Card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (!cardHolder.trim()) nextErrors.cardHolder = 'Cardholder name is required';
      if (digits.length !== 16) nextErrors.cardNumber = 'Enter a 16-digit card number';
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        nextErrors.cardExpiry = 'Use MM/YY format';
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        nextErrors.cardCvv = 'Enter 3 or 4 digit CVV';
      }
      if (digits.length === 16) {
        paymentSummary = `Card ending ${digits.slice(-4)}`;
      }
    } else if (paymentMethod === 'Net Banking') {
      const acctDigits = accountNumber.replace(/\D/g, '');
      if (!accountHolder.trim()) nextErrors.accountHolder = 'Account holder name is required';
      if (acctDigits.length < 9 || acctDigits.length > 18) {
        nextErrors.accountNumber = 'Enter a 9–18 digit account number';
      }
      if (!/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(ifscCode.trim())) {
        nextErrors.ifscCode = 'Enter valid 11-character IFSC (e.g. HDFC0001234)';
      }
      if (acctDigits.length >= 4) {
        paymentSummary = `${bankName} (••••${acctDigits.slice(-4)})`;
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitError('');
    setSubmittingOrder(true);
    try {
      const result = await placeOrder({
        address: {
          fullName: fullName.trim(),
          phone: phone.trim(),
          street: street.trim(),
          city: city.trim(),
          pincode: deliveryPincode.trim(),
        },
        addressId: selectedAddressId || undefined,
        paymentMethod,
        paymentDetails: {
          upiId: upiId.trim(),
          upiApp,
          cardNumber: cardNumber.replace(/\D/g, ''),
          expiry: cardExpiry.trim(),
          cvv: cardCvv.trim(),
          accountNumber: accountNumber.replace(/\D/g, ''),
          bankIfsc: ifscCode.trim().toUpperCase(),
        },
        paymentSummary,
        couponCode: appliedCoupon?.code || undefined,
      });

      if (result?.ok === false) {
        setSubmitError(result.error || 'Could not place order. Please review your details.');
        return;
      }

      if (result?.primaryOrder) {
        router.push(`/order-confirmation/${result.primaryOrder.id}`);
      }
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Checkout"
        subtitle="Confirm delivery details, enter payment details, and review per-shop shipments."
      />

      <form className="grid grid-2" onSubmit={handlePlaceOrder} noValidate>
        <div className="stack-md">
          <Card title="Delivery Address">
            <div className="stack-md">
              {customer.addresses.length > 0 && (
                <Dropdown
                  id="checkout-saved-address"
                  label="Select Saved Address"
                  options={customer.addresses.map((addr) => ({
                    label: `${addr.label}${addr.isDefault ? ' (Default)' : ''} — ${addr.street}, ${addr.city} (${addr.pincode})`,
                    value: addr.id,
                  }))}
                  value={selectedAddressId}
                  onChange={(e) => handleSavedAddressChange(e.target.value)}
                />
              )}
              <div className="row-between">
                <span className="text-muted">Auto-fill from GPS</span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={detectingLoc}
                  onClick={handleUseCurrentLocation}
                >
                  {detectingLoc ? 'Detecting...' : 'Use Current Location'}
                </Button>
              </div>
              {locNotice && (
                <Notification
                  variant="info"
                  message={locNotice}
                  onDismiss={() => setLocNotice('')}
                />
              )}
              {errors.location && (
                <Notification variant="warning" message={errors.location} />
              )}
              <Input
                id="checkout-name"
                label="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={errors.fullName}
                required
              />
              <Input
                id="checkout-phone"
                label="Phone Number"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={errors.phone}
                required
              />
              <Input
                id="checkout-street"
                label="Street Address"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                error={errors.street}
                required
              />
              <div className="grid grid-2">
                <Input
                  id="checkout-city"
                  label="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  error={errors.city}
                  required
                />
                <Input
                  id="checkout-pincode"
                  label="Pincode"
                  maxLength={6}
                  value={deliveryPincode}
                  onChange={(e) => setDeliveryPincode(e.target.value)}
                  error={errors.deliveryPincode}
                  required
                />
              </div>
            </div>
          </Card>

          <Card title="Payment Details">
            <div className="stack-md">
              <Dropdown
                id="checkout-payment"
                label="Payment Method"
                options={PAYMENT_OPTIONS}
                value={paymentMethod}
                onChange={(e) => {
                  setPaymentMethod(e.target.value);
                  setErrors({});
                }}
              />

              {paymentMethod === 'Cash on Delivery' && (
                <Notification
                  variant="info"
                  message="Pay in cash or scan rider UPI QR when your order arrives."
                />
              )}

              {paymentMethod === 'UPI' && (
                <div className="stack-md">
                  <Dropdown
                    id="checkout-upi-app"
                    label="UPI App"
                    options={UPI_APP_OPTIONS}
                    value={upiApp}
                    onChange={(e) => setUpiApp(e.target.value)}
                  />
                  <Input
                    id="checkout-upi-id"
                    label="UPI ID"
                    placeholder="aarav@okaxis"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    error={errors.upiId}
                    required
                  />
                </div>
              )}

              {paymentMethod === 'Card' && (
                <div className="stack-md">
                  <Input
                    id="checkout-card-holder"
                    label="Cardholder Name"
                    placeholder="Aarav Sharma"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    error={errors.cardHolder}
                    required
                  />
                  <Input
                    id="checkout-card-number"
                    label="Card Number"
                    placeholder="1234 5678 9012 3456"
                    maxLength={19}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    error={errors.cardNumber}
                    required
                  />
                  <div className="grid grid-2">
                    <Input
                      id="checkout-card-expiry"
                      label="Expiry (MM/YY)"
                      placeholder="08/28"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      error={errors.cardExpiry}
                      required
                    />
                    <Input
                      id="checkout-card-cvv"
                      label="CVV"
                      type="password"
                      placeholder="123"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      error={errors.cardCvv}
                      required
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'Net Banking' && (
                <div className="stack-md">
                  <Dropdown
                    id="checkout-bank-name"
                    label="Select Bank"
                    options={BANK_OPTIONS}
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                  />
                  <Input
                    id="checkout-account-holder"
                    label="Account Holder Name"
                    placeholder="Aarav Sharma"
                    value={accountHolder}
                    onChange={(e) => setAccountHolder(e.target.value)}
                    error={errors.accountHolder}
                    required
                  />
                  <div className="grid grid-2">
                    <Input
                      id="checkout-account-number"
                      label="Bank Account Number"
                      placeholder="123456789012"
                      maxLength={18}
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      error={errors.accountNumber}
                      required
                    />
                    <Input
                      id="checkout-ifsc"
                      label="IFSC Code"
                      placeholder="HDFC0001234"
                      maxLength={11}
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value)}
                      error={errors.ifscCode}
                      required
                    />
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        <Card
          className="sticky-summary"
          title="Order Summary"
          subtitle={`${shopGroups.length} ${shopGroups.length === 1 ? 'shop order' : 'separate shop orders'} • ${cartTotals.itemCount} items`}
        >
          <div className="stack-md">
            {shopGroups.length > 1 && (
              <Notification
                variant="info"
                title="Orders Split by Shop"
                message={`Your cart includes ${shopGroups.length} shops. Each shop gets its own order ID and dedicated delivery partner.`}
              />
            )}

            {shopGroups.map((group) => (
              <div
                key={group.shopName}
                className="stack-sm section-subcard"
              >
                <div className="row-between">
                  <strong>{group.shopName}</strong>
                  <StatusBadge variant="info">Rider: {group.deliveryPartner}</StatusBadge>
                </div>
                {group.items.map((item) => (
                  <div key={item.id} className="row-between">
                    <span className="text-muted">
                      {item.name} × {item.quantity}
                    </span>
                    <span>₹{(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
                <div className="row-between text-muted">
                  <span>Shop Delivery Fee</span>
                  <span>
                    {group.totals.deliveryFee === 0
                      ? 'Free'
                      : `₹${group.totals.deliveryFee.toFixed(2)}`}
                  </span>
                </div>
              </div>
            ))}

            <div className="stack-sm section-subcard">
              <div className="row-wrap" style={{ alignItems: 'flex-end' }}>
                <div style={{ flex: 1, minWidth: '150px' }}>
                  <Input
                    id="checkout-coupon"
                    label="Promo / Coupon Code"
                    placeholder="e.g. FRESH50"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  />
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={applyingCoupon}
                  onClick={handleApplyCoupon}
                >
                  {applyingCoupon ? 'Checking...' : 'Apply Coupon'}
                </Button>
              </div>
              {couponStatus && (
                <Notification variant={couponStatus.variant} message={couponStatus.message} />
              )}
            </div>

            <div className="stack-sm summary-total-row">
              <div className="row-between">
                <span className="text-muted">Subtotal</span>
                <span>₹{cartTotals.subtotal.toFixed(2)}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Discount</span>
                <span style={{ color: 'var(--color-success)' }}>
                  −₹{(cartTotals.discount + (appliedCoupon?.discountAmount || 0)).toFixed(2)}
                </span>
              </div>
              <div className="row-between">
                <span className="text-muted">Total Delivery Fee</span>
                <span>
                  {cartTotals.deliveryFee === 0 ? 'Free' : `₹${cartTotals.deliveryFee.toFixed(2)}`}
                </span>
              </div>
              <div className="row-between">
                <strong>Payable Total</strong>
                <strong>
                  ₹{Math.max(0, cartTotals.total - (appliedCoupon?.discountAmount || 0)).toFixed(2)}
                </strong>
              </div>
            </div>

            {submitError && (
              <Notification variant="danger" title="Checkout Failed" message={submitError} />
            )}

            <Button type="submit" fullWidth disabled={submittingOrder}>
              {submittingOrder ? 'Placing Order...' : 'Place Order'}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}

export default CheckoutPage;
