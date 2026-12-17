'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import { useShopAccess } from '../../context/ShopAccessContext';
import './AuthPages.css';

function ShopkeeperLoginPage() {
  const router = useRouter();
  const { loginShopkeeper, loginShopkeeperWithBackend } = useShopAccess();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    const trimmedId = identifier.trim();
    if (!trimmedId) {
      nextErrors.identifier = 'Enter the Shopkeeper username sent to your Notifications';
    } else if (trimmedId.includes('@')) {
      nextErrors.identifier = 'Sign in with your assigned Shopkeeper username only (email is not allowed).';
    }
    if (password.trim().length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    const result = loginShopkeeperWithBackend
      ? await loginShopkeeperWithBackend({
          identifier: trimmedId,
          password: password.trim(),
        })
      : loginShopkeeper({
          identifier: trimmedId,
          password: password.trim(),
        });
    setSubmitting(false);

    if (result.reason === 'invalid_username') {
      setErrors({
        identifier:
          result.error ||
          'Use your generated Shopkeeper username from Notifications.',
      });
      return;
    }

    if (result.reason === 'invalid_password') {
      setErrors({
        password:
          result.error ||
          'Invalid username or password. Check Notifications for your generated credentials.',
      });
      return;
    }

    setErrors({});
    router.push('/shopkeeper');
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card auth-card-shopkeeper"
        title="Shopkeeper Sign In"
        subtitle="Sign in ONLY with the generated Shopkeeper username and password delivered to your Notifications after Admin approval."
      >
        <div className="stack-md">
          <Notification
            variant="info"
            message="Once Admin approves your store, your account is updated with a Shopkeeper username and password in Notifications. Email login is disabled here."
          />

          <form className="stack-md" onSubmit={handleSubmit} noValidate autoComplete="off">
            <Input
              id="shopkeeper-login-identifier"
              label="Shopkeeper Username"
              type="text"
              placeholder="shop_owner_1234"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              error={errors.identifier}
              required
            />
            <Input
              id="shopkeeper-login-password"
              label="Password"
              type="password"
              placeholder="Enter generated password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
            />
            <Button type="submit" fullWidth loading={submitting}>
              Sign In to Shopkeeper Panel
            </Button>
          </form>

          <div className="auth-role-links">
            <span className="text-muted">
              New shopkeeper? <Link href="/register-shop">Register Your Shop</Link>
            </span>
            <Link href="/notifications" className="text-muted">
              Check Notifications for Credentials
            </Link>
            <Link href="/" className="text-muted">
              Back to Storefront
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default ShopkeeperLoginPage;
