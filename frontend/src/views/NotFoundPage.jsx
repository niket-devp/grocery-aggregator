'use client';

import Link from 'next/link';
import Card from '../components/common/Card';
import Button from '../components/common/Button';

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-[520px] px-4 py-16">
      <Card title="Page Not Found" subtitle="The route you requested does not exist.">
        <Link href="/">
          <Button>Back to Home</Button>
        </Link>
      </Card>
    </div>
  );
}

export default NotFoundPage;
