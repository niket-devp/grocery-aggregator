import { useState } from 'react';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import { usePincode } from '../../context/PincodeContext';
import './PincodeBar.css';

function PincodeBar() {
  const { pincode, setPincode, clearPincode } = usePincode();
  const [draft, setDraft] = useState(pincode);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(!pincode);

  const handleSubmit = (event) => {
    event.preventDefault();
    const cleaned = draft.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setError('Enter a valid 6-digit pincode');
      return;
    }
    setError('');
    setPincode(cleaned);
    setIsEditing(false);
  };

  const handleClear = () => {
    setDraft('');
    setError('');
    clearPincode();
    setIsEditing(true);
  };

  return (
    <div className="pincode-bar">
      <div className="container pincode-bar-inner">
        <div className="pincode-bar-status">
          <span aria-hidden="true">📍</span>
          {pincode && !isEditing ? (
            <>
              <span>
                Delivering to pincode <strong>{pincode}</strong>
              </span>
              <StatusBadge status="active">Nearby Lowest Price</StatusBadge>
            </>
          ) : (
            <span className="text-muted">
              Enter your 6-digit pincode to view nearby products at lowest prices
            </span>
          )}
        </div>

        {pincode && !isEditing ? (
          <div className="row-wrap">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setDraft(pincode);
                setIsEditing(true);
              }}
            >
              Change Pincode
            </Button>
            <Button variant="ghost" size="sm" onClick={handleClear}>
              Clear
            </Button>
          </div>
        ) : (
          <form className="pincode-bar-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="delivery-pincode" className="sr-only">
              Delivery Pincode
            </label>
            <input
              id="delivery-pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              className="pincode-bar-input"
              placeholder="Enter 6-digit pincode"
              aria-label="Delivery Pincode"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                if (error) setError('');
              }}
            />
            <Button type="submit" size="sm">
              Check Pincode
            </Button>
            {error && (
              <span className="pincode-bar-error" role="alert">
                {error}
              </span>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

export default PincodeBar;
