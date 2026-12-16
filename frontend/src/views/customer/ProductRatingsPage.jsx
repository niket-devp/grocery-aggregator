'use client';

import { useState } from 'react';
import Link from 'next/link';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import RatingStars from '../../components/common/RatingStars';
import StatusBadge from '../../components/common/StatusBadge';
import Notification from '../../components/common/Notification';
import { ProductArtwork } from '../../components/domain/ProductArtwork';
import { ALL_MOCK_PRODUCTS } from '../../data/mockData';
import { useCustomer } from '../../context/CustomerContext';

function ProductRatingsPage() {
  const {
    purchasedProductIds,
    ratings,
    submitProductRating,
  } = useCustomer();

  const [draftStars, setDraftStars] = useState({});
  const [draftComment, setDraftComment] = useState({});
  const [feedback, setFeedback] = useState(null);

  const purchasedProducts = ALL_MOCK_PRODUCTS.filter((p) => purchasedProductIds.has(p.id));
  const lockedProducts = ALL_MOCK_PRODUCTS.filter((p) => !purchasedProductIds.has(p.id)).slice(0, 3);

  const handleRate = (event, product) => {
    event.preventDefault();
    const result = submitProductRating({
      productId: product.id,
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
        </Card>

        <div className="stack-md">
          <Card
            title="Your Submitted Ratings"
            subtitle="Reviews you have posted on delivered items."
          >
            {ratings.length > 0 ? (
              <div className="stack-sm">
                {ratings.map((rev, idx) => {
                  const prod = ALL_MOCK_PRODUCTS.find((p) => p.id === rev.productId);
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

          <Card
            title="Locked (Not Yet Purchased)"
            subtitle="Purchase and receive these items to unlock rating."
          >
            <div className="stack-sm">
              {lockedProducts.map((product) => (
                <div key={product.id} className="row-between">
                  <span className="row-wrap">
                    <span className="inline-thumb-sm">
                      <ProductArtwork product={product} size={26} />
                    </span>
                    <span>{product.name}</span>
                  </span>
                  <StatusBadge variant="neutral">Purchase Required</StatusBadge>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default ProductRatingsPage;
