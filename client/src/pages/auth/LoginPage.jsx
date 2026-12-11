import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { ROLES } from '../../constants/roles';
import './AuthPages.css';

const ROLE_DEFAULT_ROUTES = {
  [ROLES.CUSTOMER]: '/',
  [ROLES.ADMIN]: '/admin',
  [ROLES.SHOPKEEPER]: '/shopkeeper',
  [ROLES.DELIVERY]: '/delivery',
};

function LoginPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState(ROLES.CUSTOMER);

  const handleSubmit = (event) => {
    event.preventDefault();
    navigate(ROLE_DEFAULT_ROUTES[role]);
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card"
        title="Sign In"
        subtitle="Select a role to preview its portal until backend auth is connected."
      >
        <form className="stack-md" onSubmit={handleSubmit}>
          <Input
            id="login-email"
            label="Email"
            type="email"
            placeholder="you@example.com"
            required
          />
          <Input
            id="login-password"
            label="Password"
            type="password"
            placeholder="Enter password"
            required
          />
          <div className="field">
            <label className="field-label" htmlFor="login-role">
              Portal Role (Preview)
            </label>
            <select
              id="login-role"
              className="field-input"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value={ROLES.CUSTOMER}>Customer</option>
              <option value={ROLES.SHOPKEEPER}>Shopkeeper</option>
              <option value={ROLES.DELIVERY}>Delivery Partner</option>
              <option value={ROLES.ADMIN}>Admin</option>
            </select>
          </div>
          <Button type="submit" fullWidth>
            Continue to Portal
          </Button>
        </form>

        <div className="auth-role-links">
          <span className="text-muted">
            New customer? <Link to="/register">Create an account</Link>
          </span>
          <span className="text-muted">
            Want to sell groceries? <Link to="/shopkeeper/onboarding">Register your shop</Link>
          </span>
        </div>
      </Card>
    </div>
  );
}

export default LoginPage;
