import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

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
          <div className="field">
            <label className="field-label" htmlFor="dp-availability">
              Availability
            </label>
            <select id="dp-availability" className="field-input">
              <option value="available">Available</option>
              <option value="offline">Offline</option>
            </select>
          </div>
          <div>
            <Button type="submit">Update Profile</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default DeliveryProfilePage;
