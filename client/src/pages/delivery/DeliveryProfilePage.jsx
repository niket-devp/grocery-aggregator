import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Dropdown from '../../components/common/Dropdown';
import Button from '../../components/common/Button';

const AVAILABILITY_OPTIONS = [
  { label: 'Available', value: 'available' },
  { label: 'Offline', value: 'offline' },
];

function DeliveryProfilePage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Delivery Partner Profile"
        subtitle="Manage your contact details, vehicle information, and availability."
      />

      <Card title="Partner Details">
        <form className="grid grid-2" onSubmit={(e) => e.preventDefault()}>
          <Input id="dp-name" label="Full Name" placeholder="Rohan Verma" />
          <Input id="dp-phone" label="Phone Number" type="tel" placeholder="+91 98765 00000" />
          <Input id="dp-vehicle" label="Vehicle Number" placeholder="MH-12-AB-1234" />
          <Dropdown
            id="dp-availability"
            label="Availability"
            options={AVAILABILITY_OPTIONS}
            defaultValue="available"
          />
          <div>
            <Button type="submit">Update Profile</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default DeliveryProfilePage;
