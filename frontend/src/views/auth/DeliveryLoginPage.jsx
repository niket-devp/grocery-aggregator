'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import { useDelivery } from '../../context/DeliveryContext';
import './AuthPages.css';

function DeliveryLoginPage() {
  const router = useRouter();
  const delivery = useDelivery();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!identifier.trim()) {
      nextErrors.identifier = 'Enter your delivery partner username or email';
    }
    if (password.trim().length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    const result = delivery?.loginDeliveryPartnerWithBackend
      ? await delivery.loginDeliveryPartnerWithBackend({
          identifier: identifier.trim(),
          password: password.trim(),
        })
      : delivery?.loginDeliveryPartner({
          identifier: identifier.trim(),
          password: password.trim(),
        });
    setSubmitting(false);

    if (result?.reason === 'invalid_password') {
      setErrors({
        password:
          result.error ||
          'Invalid password. Check your Notifications section for the generated password.',
      });
      return;
    }

    setErrors({});
    router.push('/delivery');
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card auth-card-delivery"
        title="Delivery Partner Sign In"
        subtitle="Sign in with the Delivery Partner username and password sent to your Notifications after Admin approval."
      >
        <div className="stack-md">
          <Notification
            variant="info"
            message="Approved delivery partners receive their Username and Password in Notifications once verified by Admin."
          />

          <form className="stack-md" onSubmit={handleSubmit} noValidate autoComplete="off">
            <Input
              id="dp-login-identifier"
              label="Delivery Partner Username or Email"
              type="text"
              placeholder="rider_name_1234 or email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              error={errors.identifier}
              required
            />
            <Input
              id="dp-login-password"
              label="Password"
              type="password"
              placeholder="Enter generated password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
            />
            <Button type="submit" fullWidth loading={submitting}>
              Sign In to Delivery Panel
            </Button>
          </form>

          <div className="auth-role-links">
            <span className="text-muted">
              New rider? <Link href="/delivery/register">Register as Delivery Partner</Link>
            </span>
            <Link href="/notifications" className="text-muted">
              Check Notifications for Credentials
            </Link>
            <Link href="/" className="text-muted">
              Back to Customer Storefront
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default DeliveryLoginPage;
