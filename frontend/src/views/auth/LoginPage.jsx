'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useCustomer } from '../../context/CustomerContext';
import './AuthPages.css';

function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginCustomer } = useCustomer();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});

  const redirectTo = searchParams.get('redirect') || '/';

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!email.trim() || !email.includes('@')) {
      nextErrors.email = 'Enter a valid email address';
    }
    if (password.trim().length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    loginCustomer({ email: email.trim() });
    router.push(redirectTo);
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card"
        title="Sign In"
        subtitle="Sign in to browse nearby groceries, manage your cart, and track orders."
      >
        <form className="stack-md" onSubmit={handleSubmit} noValidate autoComplete="off">
          <Input
            id="login-email"
            label="Email"
            type="email"
            placeholder="you@example.com"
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
          <Button type="submit" fullWidth>
            Sign In
          </Button>
        </form>

        <div className="auth-role-links">
          <span className="text-muted">
            New customer? <Link href="/register">Create an account</Link>
          </span>
          <span className="text-muted">
            Want to sell groceries? <Link href="/register-shop">Register your shop</Link>
          </span>
        </div>
      </Card>
    </div>
  );
}

export default LoginPage;
