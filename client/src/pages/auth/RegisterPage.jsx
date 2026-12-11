import { Link, useNavigate } from 'react-router-dom';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import './AuthPages.css';

function RegisterPage() {
  const navigate = useNavigate();

  const handleSubmit = (event) => {
    event.preventDefault();
    navigate('/login');
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card"
        title="Customer Registration"
        subtitle="Create an account to browse groceries and place orders."
      >
        <form className="stack-md" onSubmit={handleSubmit}>
          <Input id="reg-name" label="Full Name" placeholder="Niket Markana" required />
          <Input
            id="reg-email"
            label="Email"
            type="email"
            placeholder="niket@example.com"
            required
          />
          <Input id="reg-phone" label="Phone Number" type="tel" placeholder="+91 98765 43210" required />
          <Input
            id="reg-password"
            label="Password"
            type="password"
            placeholder="Minimum 8 characters"
            required
          />
          <Button type="submit" fullWidth>
            Create Account
          </Button>
        </form>

        <div className="auth-role-links">
          <span className="text-muted">
            Already registered? <Link to="/login">Sign in</Link>
          </span>
        </div>
      </Card>
    </div>
  );
}

export default RegisterPage;
