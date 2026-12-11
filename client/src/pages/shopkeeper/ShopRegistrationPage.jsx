import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

function ShopRegistrationPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Shop Registration & Documents"
        subtitle="Submit your store details and verification documents for Admin approval."
      />

      <Card title="Store Details & KYC">
        <form className="grid grid-2" onSubmit={(e) => e.preventDefault()}>
          <Input id="shop-name" label="Shop Name" placeholder="Green Valley Mart" required />
          <Input id="shop-phone" label="Contact Number" type="tel" placeholder="+91 98765 43210" required />
          <Input id="shop-address" label="Shop Address" placeholder="Street, Area, City, PIN" required />
          <Input id="shop-license" label="GST / Trade License Number" placeholder="27ABCDE1234F1Z5" required />
          <Input id="shop-doc" label="Business Document (PDF/Image)" type="file" />
          <div className="field" style={{ justifyContent: 'flex-end' }}>
            <Button type="submit">Submit Registration</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default ShopRegistrationPage;
