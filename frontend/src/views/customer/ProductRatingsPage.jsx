'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import RatingStars from '../../components/common/RatingStars';
import StatusBadge from '../../components/common/StatusBadge';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import { ProductArtwork } from '../../components/domain/ProductArtwork';
import { useCustomer } from '../../context/CustomerContext';

const DELIVERED_STATUSES = new Set([
  'delivered',
  'return_requested',
  'return_approved',
  'returned',
  'replace_requested',
  'replace_approved',
  'replaced',
]);

function ProductRatingsPage() {
  const {
    orders,
    ratings,
    submitProductRating,
  } = useCustomer();

  const [draftStars, setDraftStars] = useState({});
  const [draftComment, setDraftComment] = useState({});
  const [feedback, setFeedback] = useState(null);

  const purchasedProducts = useMemo(() => {
    const byId = new Map();
    orders
      .filter((o) => DELIVERED_STATUSES.has(o.status))
      .forEach((order) => {
        (order.items || []).forEach((item) => {
          const id = item.productId || item.id;
          if (id && !byId.has(id)) {
            byId.set(id, {
              id,
              masterProductId: item.masterProductId,
              orderId: order.rawId || order.id,
              name: item.name,
              unit: item.unit,
              shopName: order.shopName,
            });
          }
        });
      });
    return Array.from(byId.values());
  }, [orders]);

  const handleRate = async (event, product) => {
    event.preventDefault();
    const result = await submitProductRating({
      productId: product.id,
      masterProductId: product.masterProductId,
      orderId: product.orderId,
      rating: draftStars[product.id] || 5,
      comment: draftComment[product.id] || '',
    });
    if (result.ok) {
      setFeedback({ variant: 'success', text: `Submitted rating for ${product.name}.` });
      setDraftComment((prev) => ({ ...prev, [product.id]: '' }));
    } else {
      setFeedback({ variant: 'warning', text: result.error });
    }
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title="Product Ratings"
        subtitle="Rate products from your delivered orders. Unpurchased items cannot be rated."
      />

      {feedback && (
        <Notification
          variant={feedback.variant}
          message={feedback.text}
          onDismiss={() => setFeedback(null)}
        />
      )}

      <div className="grid grid-2">
        <Card
          title="Eligible Purchased Products"
          subtitle="Products from your delivered orders ready for rating."
        >
          {purchasedProducts.length > 0 ? (
            <div className="stack-md">
              {purchasedProducts.map((product) => {
                const existing = ratings.find((r) => r.productId === product.id);
                const currentStars = draftStars[product.id] ?? existing?.rating ?? 5;

                return (
                  <form
                    key={product.id}
                    className="stack-sm list-row-divider"
                    onSubmit={(e) => handleRate(e, product)}
                  >
                    <div className="row-between">
                      <Link href={`/products/${product.id}`} className="row-wrap">
                        <div className="inline-thumb-sm">
                          <ProductArtwork product={product} size={26} />
                        </div>
                        <strong>{product.name}</strong>
                      </Link>
                      <StatusBadge status="delivered">Verified Purchase</StatusBadge>
                    </div>

                    <RatingStars
                      value={currentStars}
                      onChange={(val) =>
                        setDraftStars((prev) => ({ ...prev, [product.id]: val }))
                      }
                      ariaLabel={`Rate ${product.name}`}
                    />

                    <Input
                      placeholder="Write a review..."
                      aria-label={`Review for ${product.name}`}
                      value={draftComment[product.id] ?? ''}
                      onChange={(e) =>
                        setDraftComment((prev) => ({ ...prev, [product.id]: e.target.value }))
                      }
                    />

                    <div>
                      <Button type="submit" size="sm">
                        {existing ? 'Update Rating' : 'Submit Rating'}
                      </Button>
                    </div>
                  </form>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="No delivered items yet"
              description="Once an order is delivered, you can rate purchased products here."
              action={
                <Link href="/products">
                  <Button variant="outline" size="sm">Browse Groceries</Button>
                </Link>
              }
            />
          )}
        </Card>

        <Card
          title="Your Submitted Ratings"
          subtitle="Reviews you have posted on delivered items."
        >
          {ratings.length > 0 ? (
            <div className="stack-sm">
              {ratings.map((rev, idx) => {
                const prod = purchasedProducts.find((p) => p.id === rev.productId);
                return (
                  <div
                    key={`${rev.productId}-${idx}`}
                    className="stack-sm list-row-divider"
                  >
                    <div className="row-between">
                      <strong>{prod?.name || rev.productId}</strong>
                      <RatingStars value={rev.rating} readOnly />
                    </div>
                    <p className="text-muted">{rev.comment || 'No comment added'}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-muted">No ratings submitted yet.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

export default ProductRatingsPage;
