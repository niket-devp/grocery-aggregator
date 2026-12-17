'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import { useCustomer } from '../../context/CustomerContext';
import './AuthPages.css';

function RegisterPage() {
  const router = useRouter();
  const { registerCustomerWithBackend } = useCustomer();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Full name is required';
    if (username.trim() && username.trim().length < 3) {
      nextErrors.username = 'Username must be at least 3 characters';
    }
    if (!email.trim() || !email.includes('@')) nextErrors.email = 'Valid email is required';
    if (!phone.trim() || phone.replace(/\D/g, '').length < 10) {
      nextErrors.phone = 'Enter a valid 10-digit phone number';
    }
    if (password.trim().length < 8) {
      nextErrors.password = 'Password must be at least 8 characters';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await registerCustomerWithBackend({
        name: name.trim(),
        username: username.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });
      router.push('/login');
    } catch (err) {
      setErrors({ form: err.message || 'Unable to create account. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card"
        title="Customer Registration"
        subtitle="Create an account to browse groceries and place orders."
      >
        <div className="stack-md">
          {errors.form && (
            <Notification variant="danger" message={errors.form} onDismiss={() => setErrors({})} />
          )}

          <form className="stack-md" onSubmit={handleSubmit} noValidate>
            <Input
              id="reg-name"
              label="Full Name"
              placeholder="Aarav Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              required
            />
            <Input
              id="reg-username"
              label="Username (optional)"
              placeholder="aarav_sharma"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              error={errors.username}
            />
            <Input
              id="reg-email"
              label="Email"
              type="email"
              placeholder="aarav@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              required
            />
            <Input
              id="reg-phone"
              label="Phone Number"
              type="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              error={errors.phone}
              required
            />
            <Input
              id="reg-password"
              label="Password"
              type="password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
            />
            <Button type="submit" fullWidth loading={submitting}>
              Create Account
            </Button>
          </form>

          <div className="auth-role-links">
            <span className="text-muted">
              Already registered? <Link href="/login">Sign in</Link>
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default RegisterPage;
