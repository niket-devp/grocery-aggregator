import { Link } from 'react-router-dom';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

function NotFoundPage() {
  return (
    <div className="container" style={{ padding: '4rem 1rem', maxWidth: '520px' }}>
      <Card title="Page Not Found" subtitle="The route you requested does not exist.">
        <Link to="/">
          <Button>Back to Home</Button>
        </Link>
      </Card>
    </div>
  );
}

export default NotFoundPage;
