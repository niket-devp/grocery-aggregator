'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { useCustomer } from '../../context/CustomerContext';
import './AuthPages.css';

function RegisterPage() {
  const router = useRouter();
  const { registerCustomer } = useCustomer();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!name.trim()) nextErrors.name = 'Full name is required';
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

    registerCustomer({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
    });
    router.push('/login');
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card"
        title="Customer Registration"
        subtitle="Create an account to browse groceries and place orders."
      >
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
          <Button type="submit" fullWidth>
            Create Account
          </Button>
        </form>

        <div className="auth-role-links">
          <span className="text-muted">
            Already registered? <Link href="/login">Sign in</Link>
          </span>
        </div>
      </Card>
    </div>
  );
}

export default RegisterPage;
