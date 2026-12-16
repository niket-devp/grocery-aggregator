'use client';

import { useState } from 'react';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import { MapPinIcon } from '../common/Icons';
import { usePincode } from '../../context/PincodeContext';
import { detectCurrentLocation } from '../../utils/geolocation';
import './PincodeBar.css';

function PincodeBar() {
  const { pincode, locationDetails, setPincode, clearPincode } = usePincode();
  const [draft, setDraft] = useState(pincode);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(!pincode);
  const [detecting, setDetecting] = useState(false);

  const handleSubmit = (event) => {
    event.preventDefault();
    const cleaned = draft.trim();
    if (!/^\d{6}$/.test(cleaned)) {
      setError('Enter a valid 6-digit pincode');
      return;
    }
    setError('');
    setPincode(cleaned, null);
    setIsEditing(false);
  };

  const handleClear = () => {
    setDraft('');
    setError('');
    clearPincode();
    setIsEditing(true);
  };

  const handleDetectLocation = async () => {
    setError('');
    setDetecting(true);
    try {
      const detected = await detectCurrentLocation();
      if (!/^\d{6}$/.test(detected.pincode)) {
        setError('Could not detect a 6-digit pincode for your GPS position.');
        return;
      }
      setDraft(detected.pincode);
      setPincode(detected.pincode, detected);
      setIsEditing(false);
    } catch (err) {
      setError(err.message || 'Unable to detect location.');
    } finally {
      setDetecting(false);
    }
  };

  const locationSummary = [locationDetails?.city, locationDetails?.state, locationDetails?.country]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="pincode-bar">
      <div className="container pincode-bar-inner">
        <div className="pincode-bar-status">
          <span className="pincode-bar-pin" aria-hidden="true">
            <MapPinIcon size={15} />
          </span>
          {pincode && !isEditing ? (
            <>
              <span>
                Delivering to pincode <strong className="tabular-nums">{pincode}</strong>
                {locationSummary ? ` • ${locationSummary}` : ''}
              </span>
              <StatusBadge status="active">Nearby Lowest Price</StatusBadge>
            </>
          ) : (
            <span className="text-muted">
              Enter your 6-digit pincode or detect current location to view nearby products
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
              className="pincode-bar-input tabular-nums"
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
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={detecting}
              onClick={handleDetectLocation}
            >
              {detecting ? 'Detecting...' : 'Use Current Location'}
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
