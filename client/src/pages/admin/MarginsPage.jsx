import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

function MarginsPage() {
  return (
    <div className="stack-lg">
      <PageHeader
        title="Margin Configuration"
        subtitle="Configure platform, shopkeeper, and delivery partner margin splits."
      />

      <Card title="Commission & Margin Rules" subtitle="Default percentages applied to order settlements.">
        <form className="grid grid-3" onSubmit={(e) => e.preventDefault()}>
          <Input id="platform-margin" label="Platform Margin (%)" type="number" defaultValue="10" />
          <Input id="shopkeeper-margin" label="Shopkeeper Share (%)" type="number" defaultValue="80" />
          <Input id="delivery-margin" label="Delivery Partner Share (%)" type="number" defaultValue="10" />
          <div>
            <Button type="submit">Save Margins</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default MarginsPage;
