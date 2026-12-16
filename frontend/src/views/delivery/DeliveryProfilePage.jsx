'use client';

import { useState } from 'react';
import PageHeader from '../../components/common/PageHeader';
import Input from '../../components/common/Input';
import Dropdown from '../../components/common/Dropdown';
import ProfilePanel from '../../components/domain/ProfilePanel';
import { useDelivery } from '../../context/DeliveryContext';

const AVAILABILITY_OPTIONS = [
  { label: 'Available', value: 'available' },
  { label: 'Offline', value: 'offline' },
];

const VEHICLE_OPTIONS = [
  { label: 'EV Scooter', value: 'EV Scooter' },
  { label: 'Motorbike', value: 'Motorbike' },
  { label: 'Petrol Scooter', value: 'Petrol Scooter' },
  { label: 'E-Cycle', value: 'E-Cycle' },
];

function DeliveryProfilePage() {
  const {
    partnerProfile,
    isDeliveryAuthenticated,
    updatePartnerProfile,
    logoutDeliveryPartner,
  } = useDelivery();

  const [city, setCity] = useState(partnerProfile.city);
  const [vehicleType, setVehicleType] = useState(partnerProfile.vehicleType);
  const [vehicleNumber, setVehicleNumber] = useState(partnerProfile.vehicleNumber);
  const [licenseNumber, setLicenseNumber] = useState(partnerProfile.licenseNumber);
  const [availability, setAvailability] = useState(partnerProfile.availability);

  return (
    <div className="stack-lg">
      <PageHeader
        title="Delivery Partner Profile"
        subtitle="Manage your partner details, vehicle info, shift availability, and account settings."
      />

      <ProfilePanel
        profile={partnerProfile}
        isAuthenticated={isDeliveryAuthenticated}
        loginPath="/delivery/login"
        onSaveProfile={(payload) =>
          updatePartnerProfile({
            ...payload,
            city: city.trim() || partnerProfile.city,
            vehicleType,
            vehicleNumber: vehicleNumber.trim().toUpperCase() || partnerProfile.vehicleNumber,
            licenseNumber: licenseNumber.trim().toUpperCase() || partnerProfile.licenseNumber,
            availability,
          })
        }
        onToggleNotifications={(checked) =>
          updatePartnerProfile({ notificationsEnabled: checked })
        }
        onLogout={logoutDeliveryPartner}
        onResetExtra={() => {
          setCity(partnerProfile.city);
          setVehicleType(partnerProfile.vehicleType);
          setVehicleNumber(partnerProfile.vehicleNumber);
          setLicenseNumber(partnerProfile.licenseNumber);
          setAvailability(partnerProfile.availability);
        }}
        renderExtraFields={({ isEditing }) => (
          <>
            <Input
              id="dp-city"
              label="Service Zone / City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              disabled={!isEditing}
            />
            <Dropdown
              id="dp-vehicle-type"
              label="Vehicle Type"
              options={VEHICLE_OPTIONS}
              value={vehicleType}
              onChange={(e) => setVehicleType(e.target.value)}
              disabled={!isEditing}
            />
            <Input
              id="dp-vehicle"
              label="Vehicle Number"
              value={vehicleNumber}
              onChange={(e) => setVehicleNumber(e.target.value)}
              disabled={!isEditing}
            />
            <Input
              id="dp-license"
              label="Driving License Number"
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
              disabled={!isEditing}
            />
            <Dropdown
              id="dp-availability"
              label="Availability"
              options={AVAILABILITY_OPTIONS}
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              disabled={!isEditing}
            />
          </>
        )}
      />
    </div>
  );
}

export default DeliveryProfilePage;
