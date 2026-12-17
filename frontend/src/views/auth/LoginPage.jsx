'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import Notification from '../../components/common/Notification';
import { useCustomer } from '../../context/CustomerContext';
import './AuthPages.css';

function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginCustomerWithBackend, forgotPasswordWithBackend } = useCustomer();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState({ type: '', message: '' });
  const [resetSending, setResetSending] = useState(false);

  const redirectTo = searchParams.get('redirect') || '/';

  const handleSubmit = async (event) => {
    event.preventDefault();
    const rawId = email.trim();
    const nextErrors = {};
    if (!rawId || (rawId.includes('@') && !rawId.includes('.'))) {
      nextErrors.email = 'Enter a valid email address or username';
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
      await loginCustomerWithBackend({ identifier: rawId, password });
      router.push(redirectTo);
    } catch (err) {
      setErrors({ form: err.message || 'Sign in failed. Please check your credentials.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (event) => {
    event.preventDefault();
    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setResetStatus({ type: 'danger', message: 'Enter a valid email address.' });
      return;
    }
    setResetSending(true);
    setResetStatus({ type: '', message: '' });
    try {
      await forgotPasswordWithBackend(resetEmail.trim());
      setResetStatus({
        type: 'success',
        message: 'If an account exists for that email, a reset link has been sent.',
      });
    } catch (err) {
      setResetStatus({ type: 'danger', message: err.message || 'Failed to request reset link.' });
    } finally {
      setResetSending(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card"
        title="Sign In"
        subtitle="Sign in to browse nearby groceries, manage your cart, and track orders."
      >
        <div className="stack-md">
          {errors.form && (
            <Notification variant="danger" message={errors.form} onDismiss={() => setErrors({})} />
          )}

          <form className="stack-md" onSubmit={handleSubmit} noValidate autoComplete="off">
            <Input
              id="login-email"
              label="Email"
              type="email"
              placeholder="you@example.com or username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              required
            />
            <Input
              id="login-password"
              label="Password"
              type="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
            />
            <Button type="submit" fullWidth loading={submitting}>
              Sign In
            </Button>
          </form>

          <div className="auth-role-links">
            <button
              type="button"
              className="text-left text-xs font-semibold text-[var(--color-primary)] hover:underline"
              onClick={() => {
                setResetEmail(email.includes('@') ? email : '');
                setResetStatus({ type: '', message: '' });
                setResetOpen(true);
              }}
            >
              Forgot password?
            </button>
            <span className="text-muted">
              New customer? <Link href="/register">Create an account</Link>
            </span>
            <span className="text-muted">
              Want to sell groceries? <Link href="/register-shop">Register your shop</Link>
            </span>
          </div>
        </div>
      </Card>

      <Modal
        isOpen={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset Password"
        size="sm"
      >
        <form className="stack-md" onSubmit={handleForgotSubmit} noValidate>
          {resetStatus.message && (
            <Notification variant={resetStatus.type || 'info'} message={resetStatus.message} />
          )}
          <Input
            id="reset-email"
            label="Registered Email"
            type="email"
            placeholder="you@example.com"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            required
          />
          <div className="row-end">
            <Button type="button" variant="secondary" onClick={() => setResetOpen(false)}>
              Close
            </Button>
            <Button type="submit" loading={resetSending}>
              Send Reset Link
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default LoginPage;
