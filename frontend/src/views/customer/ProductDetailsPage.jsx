'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import RatingStars from '../../components/common/RatingStars';
import Input from '../../components/common/Input';
import Notification from '../../components/common/Notification';
import EmptyState from '../../components/common/EmptyState';
import LoadingIndicator from '../../components/common/LoadingIndicator';
import OrderStatusStepper from '../../components/domain/OrderStatusStepper';
import { ProductArtwork } from '../../components/domain/ProductArtwork';
import { fetchProductById } from '../../apiService/customerProductsApi';
import { useCustomer } from '../../context/CustomerContext';
import { usePincode } from '../../context/PincodeContext';

function ProductDetailsPage() {
  const { productId } = useParams() || {};
  const {
    addToCart,
    incrementQuantity,
    decrementQuantity,
    getCartQuantity,
    canRateProduct,
    submitProductRating,
    getProductRatings,
    requestOutOfStockNotify,
    hasRequestedStockNotify,
  } = useCustomer();

  const { pincode } = usePincode();

  const [product, setProduct] = useState(null);
  const [remoteRatings, setRemoteRatings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStars, setSelectedStars] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [notifyFeedback, setNotifyFeedback] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetchProductById(productId, controller.signal)
      .then((res) => {
        setProduct(res?.product || null);
        const mapped = Array.isArray(res?.ratings)
          ? res.ratings.map((r) => ({
              id: r.id,
              author: r.users?.fullname || r.author || 'Verified Customer',
              rating: Number(r.rating || 5),
              comment: r.comment || '',
              date: r.created_at ? String(r.created_at).slice(0, 10) : '',
            }))
          : [];
        setRemoteRatings(mapped);
      })
      .catch(() => {
        setProduct(null);
        setRemoteRatings([]);
      })
      .finally(() => {
        setLoading(false);
      });
    return () => controller.abort();
  }, [productId]);

  if (loading) {
    return <LoadingIndicator fullWidth label="Loading product details..." />;
  }

  if (!product) {
    return (
      <EmptyState
        title="Product not found"
        description="This grocery item could not be found."
        action={
          <Link href="/products">
            <Button>Back to Catalog</Button>
          </Link>
        }
      />
    );
  }

  const quantity = getCartQuantity(product.id);
  const isOutOfStock = product.stock <= 0;
  const isNotified = hasRequestedStockNotify(product.id);
  const stockStatus = isOutOfStock ? 'out_of_stock' : product.stock <= 5 ? 'low_stock' : 'in_stock';
  const stockLabel = isOutOfStock ? 'Out of stock' : product.stock <= 5 ? `Only ${product.stock} left` : 'In stock';
  const eligibleToRate = canRateProduct(product.id) || canRateProduct(product.masterProductId);
  const localReviews = getProductRatings(product.id);
  const productReviews = [
    ...localReviews,
    ...remoteRatings.filter(
      (remote) =>
        !localReviews.some(
          (loc) => loc.author === remote.author && loc.comment === remote.comment && loc.rating === remote.rating
        )
    ),
  ];

  const handleRatingSubmit = async (event) => {
    event.preventDefault();
    setSubmittingRating(true);
    try {
      const result = await submitProductRating({
        productId: product.id,
        masterProductId: product.masterProductId,
        rating: selectedStars,
        comment: reviewComment,
      });
      if (result.ok) {
        setFeedback({ variant: 'success', text: 'Your product rating has been saved.' });
        setReviewComment('');
      } else {
        setFeedback({ variant: 'warning', text: result.error });
      }
    } finally {
      setSubmittingRating(false);
    }
  };

  return (
    <div className="stack-lg">
      <PageHeader
        title={product.name}
        subtitle={`${product.unit} • Sold by ${product.shopName}`}
        actions={
          <Link href="/products">
            <Button variant="secondary" size="sm">
              Back to Catalog
            </Button>
          </Link>
        }
      />

      <div className="grid grid-2">
        <Card>
          <div className="stack-md">
            <div className="product-card-media" style={{ height: '240px', fontSize: '5rem' }}>
              {product.discountPercent > 0 && (
                <span className="product-card-discount">{product.discountPercent}% OFF</span>
              )}
              {product.imageUrl ? (
                <img src={product.imageUrl} alt={product.name} />
              ) : (
                <ProductArtwork product={product} size={116} />
              )}
            </div>
            <div className="row-between">
              <StatusBadge status={stockStatus}>{stockLabel}</StatusBadge>
              <div className="row-wrap">
                <RatingStars value={product.rating} readOnly />
                <span className="text-muted">({product.reviewCount} reviews)</span>
              </div>
            </div>
          </div>
        </Card>

        <Card title="Product Overview">
          <div className="stack-md">
            <p className="text-muted">{product.description}</p>

            <div className="row-wrap">
              <strong style={{ fontSize: '1.5rem' }}>₹{product.price}</strong>
              {product.mrp > product.price && (
                <span className="product-card-mrp">₹{product.mrp}</span>
              )}
              {product.discountPercent > 0 && (
                <StatusBadge variant="success">Save {product.discountPercent}%</StatusBadge>
              )}
            </div>

            {isOutOfStock ? (
              <div className="stack-sm">
                <div className="row-wrap">
                  <Button
                    variant={isNotified ? 'secondary' : 'outline'}
                    disabled={isNotified}
                    onClick={async () => {
                      await requestOutOfStockNotify(product, pincode);
                      setNotifyFeedback(
                        `Out-of-stock alert for ${product.name} added to your Notification Center.`
                      );
                    }}
                  >
                    {isNotified ? 'Notified' : 'Notify Me'}
                  </Button>
                  {isNotified && (
                    <Link href="/notifications">
                      <Button variant="ghost" size="sm">
                        View in Notification Center
                      </Button>
                    </Link>
                  )}
                </div>
                {notifyFeedback && <Notification variant="info" message={notifyFeedback} />}
              </div>
            ) : quantity > 0 ? (
              <div className="row-wrap">
                <Button variant="secondary" onClick={() => decrementQuantity(product.id)}>
                  −
                </Button>
                <strong>{quantity} in cart</strong>
                <Button
                  variant="secondary"
                  disabled={quantity >= product.stock}
                  onClick={() => incrementQuantity(product.id)}
                >
                  +
                </Button>
                <Link href="/cart">
                  <Button>Go to Cart</Button>
                </Link>
              </div>
            ) : (
              <Button onClick={() => addToCart(product)}>
                Add to Cart
              </Button>
            )}
          </div>
        </Card>
      </div>

      <div className="grid grid-2">
        <Card title="Customer Reviews">
          {productReviews.length > 0 ? (
            <div className="stack-sm">
              {productReviews.map((rev, idx) => (
                <div key={`${rev.author}-${idx}`} className="stack-sm list-row-divider">
                  <div className="row-between">
                    <strong>{rev.author}</strong>
                    <RatingStars value={rev.rating} readOnly />
                  </div>
                  <p className="text-muted">{rev.comment || 'Verified purchase rating'}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted">No written reviews for this product yet.</p>
          )}
        </Card>

        <Card title="Rate This Product">
          {eligibleToRate ? (
            <form className="stack-md" onSubmit={handleRatingSubmit}>
              <div className="field">
                <span className="field-label">Your Rating</span>
                <RatingStars value={selectedStars} onChange={setSelectedStars} />
              </div>
              <Input
                label="Review Comment"
                placeholder="Share quality, freshness, or packaging feedback..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
              />
              {feedback && (
                <Notification variant={feedback.variant} message={feedback.text} />
              )}
              <Button type="submit" disabled={submittingRating}>
                {submittingRating ? 'Submitting...' : 'Submit Rating'}
              </Button>
            </form>
          ) : (
            <Notification
              variant="info"
              title="Verified Purchase Required"
              message="Only customers who have received this product in a delivered order can rate it."
            />
          )}
        </Card>
      </div>
    </div>
  );
}

export default ProductDetailsPage;
