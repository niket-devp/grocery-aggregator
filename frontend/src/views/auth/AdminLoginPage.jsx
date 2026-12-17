'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import { useAdmin } from '../../context/AdminContext';
import './AuthPages.css';

function AdminLoginPage() {
  const router = useRouter();
  const admin = useAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Enter a valid admin email';
    }
    if (password.trim().length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      if (admin?.loginAdminWithBackend) {
        await admin.loginAdminWithBackend({ email: email.trim(), password });
      } else if (admin) {
        admin.loginAdmin({ email: email.trim() });
      }
      router.push('/admin');
    } catch (err) {
      setErrors({ form: err.message || 'Admin login failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card auth-card-admin"
        title="Admin Sign In"
        subtitle="Sign in to manage shopkeepers, catalog, inventory, orders, margins, and reports."
      >
        <div className="stack-md">
          {errors.form ? (
            <Notification variant="danger" message={errors.form} onDismiss={() => setErrors({})} />
          ) : (
            <Notification
              variant="info"
              message="Sign in with an authorized FreshCart Administrator account."
            />
          )}

          <form className="stack-md" onSubmit={handleSubmit} noValidate autoComplete="off">
            <Input
              id="admin-login-email"
              label="Admin Email"
              type="email"
              placeholder="admin@freshcart.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              required
            />
            <Input
              id="admin-login-password"
              label="Password"
              type="password"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
            />
            <Button type="submit" fullWidth loading={submitting}>
              Sign In to Admin Panel
            </Button>
          </form>

          <div className="auth-role-links">
            <Link href="/" className="text-muted">
              Back to Customer Storefront
            </Link>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default AdminLoginPage;
