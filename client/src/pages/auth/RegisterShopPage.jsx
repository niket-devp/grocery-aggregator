import { useState } from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import Notification from '../../components/common/Notification';
import StatusBadge from '../../components/common/StatusBadge';
import { useShopAccess } from '../../context/ShopAccessContext';
import './AuthPages.css';
import './RegisterShopPage.css';

function RegisterShopPage() {
  const { submittedRequest, isShopkeeperApproved, submitShopRequest } = useShopAccess();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [errors, setErrors] = useState({});

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    const digits = mobile.replace(/\D/g, '');

    if (!name.trim()) nextErrors.name = 'Your name is required';
    if (digits.length !== 10) nextErrors.mobile = 'Enter a valid 10-digit mobile number';
    if (!email.trim() || !email.includes('@')) nextErrors.email = 'Enter a valid email address';
    if (!location.trim()) nextErrors.location = 'Location is required';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    submitShopRequest({
      name: name.trim(),
      phone: digits,
      email: email.trim(),
      location: location.trim(),
    });
  };

  return (
    <div className="auth-wrapper">
      <Card
        className="auth-card"
        title="Register Your Shop"
        subtitle="Submit your details for Admin verification to unlock the Shopkeeper Portal."
      >
        {submittedRequest ? (
          <div className="stack-md">
            <Notification
              variant={isShopkeeperApproved ? 'success' : 'info'}
              title={
                isShopkeeperApproved
                  ? 'Shop Request Approved!'
                  : 'Shop Registration Request Submitted'
              }
              message={
                isShopkeeperApproved
                  ? 'Admin has approved your request. You can now access the Shopkeeper Portal.'
                  : 'Your request is awaiting Admin approval. Access to /shopkeeper unlocks once approved.'
              }
            />

            <div className="stack-sm">
              <div className="row-between">
                <span className="text-muted">Applicant</span>
                <strong>{submittedRequest.owner}</strong>
              </div>
              <div className="row-between">
                <span className="text-muted">Mobile</span>
                <span>{submittedRequest.phone}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Email</span>
                <span>{submittedRequest.email}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Location</span>
                <span>{submittedRequest.city}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Status</span>
                <StatusBadge status={submittedRequest.status} />
              </div>
            </div>

            {isShopkeeperApproved && (
              <Link to="/shopkeeper">
                <Button fullWidth>Open Shopkeeper Portal</Button>
              </Link>
            )}
          </div>
        ) : (
          <form className="stack-md" onSubmit={handleSubmit} noValidate>
            <Input
              id="shop-req-name"
              label="Your Name"
              placeholder="Ramesh Patel"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              required
            />

            <div className="field">
              <label className="field-label is-required" htmlFor="shop-req-mobile">
                Mobile Number
              </label>
              <div className="phone-input-group">
                <span className="phone-prefix">+91</span>
                <input
                  id="shop-req-mobile"
                  type="tel"
                  maxLength={10}
                  className={`field-input ${errors.mobile ? 'is-error' : ''}`.trim()}
                  placeholder="9876543210"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  aria-invalid={Boolean(errors.mobile) || undefined}
                  required
                />
              </div>
              {errors.mobile && (
                <span className="field-error" role="alert">
                  {errors.mobile}
                </span>
              )}
            </div>

            <Input
              id="shop-req-email"
              label="Email"
              type="email"
              placeholder="shop@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={errors.email}
              required
            />

            <Input
              id="shop-req-location"
              label="Location"
              placeholder="Baner, Pune - 411001"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              error={errors.location}
              required
            />

            <Button type="submit" fullWidth>
              Submit Details
            </Button>
          </form>
        )}

        <div className="shop-mail-box">
          Or mail at{' '}
          <a href="mailto:bd@freshkartin" className="shop-mail-link">
            bd@freshkartin
          </a>
        </div>
      </Card>
    </div>
  );
}

export default RegisterShopPage;
