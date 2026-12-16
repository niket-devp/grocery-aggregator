'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import { BellIcon, StarIcon } from '../common/Icons';
import { ProductArtwork } from './ProductArtwork';
import './ProductCard.css';

function ProductCard({
  product,
  quantity = 0,
  onAdd,
  onIncrement,
  onDecrement,
  onNotify,
  isNotified = false,
  detailPath,
}) {
  const {
    name,
    unit,
    price,
    mrp,
    discountPercent,
    rating,
    stock = 0,
    shopName,
    imageUrl,
    emoji = '🛒',
  } = product;

  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [imageUrl]);

  const isOutOfStock = stock <= 0;
  const stockStatus = isOutOfStock ? 'out_of_stock' : stock <= 5 ? 'low_stock' : 'in_stock';
  const stockLabel = isOutOfStock ? 'Out of stock' : stock <= 5 ? `Only ${stock} left` : 'In stock';

  const mediaContent = (
    <div className="product-card-media">
      {discountPercent > 0 && (
        <span className="product-card-discount">{discountPercent}% OFF</span>
      )}
      {imageUrl && !imageError ? (
        <img src={imageUrl} alt={name} onError={() => setImageError(true)} />
      ) : imageError ? (
        <span aria-hidden="true">{emoji}</span>
      ) : (
        <ProductArtwork product={product} />
      )}
    </div>
  );

  return (
    <article className="product-card">
      {detailPath ? <Link href={detailPath}>{mediaContent}</Link> : mediaContent}

      <div className="product-card-meta">
        <span className="product-card-unit">{unit}</span>
        <StatusBadge status={stockStatus}>{stockLabel}</StatusBadge>
      </div>

      <div className="stack-sm" style={{ gap: '0.2rem' }}>
        <h3 className="product-card-title">
          {detailPath ? <Link href={detailPath}>{name}</Link> : name}
        </h3>
        {shopName && <p className="product-card-shop">{shopName}</p>}
        {typeof rating === 'number' && (
          <div className="product-card-rating">
            <StarIcon size={12} />
            <span>{rating.toFixed(1)}</span>
          </div>
        )}
      </div>

      <div className="product-card-footer">
        <div className="product-card-pricing tabular-nums">
          <span className="product-card-price">₹{price}</span>
          {mrp > price && <span className="product-card-mrp">₹{mrp}</span>}
        </div>

        {isOutOfStock ? (
          <Button
            size="sm"
            variant={isNotified ? 'secondary' : 'outline'}
            disabled={isNotified}
            onClick={() => onNotify && onNotify(product)}
          >
            <BellIcon size={13} />
            <span>{isNotified ? 'Notified' : 'Notify Me'}</span>
          </Button>
        ) : quantity > 0 ? (
          <div className="product-card-stepper" aria-label={`Quantity controls for ${name}`}>
            <button
              type="button"
              onClick={() => onDecrement && onDecrement(product)}
              aria-label={`Decrease ${name} quantity`}
            >
              −
            </button>
            <span className="tabular-nums">{quantity}</span>
            <button
              type="button"
              onClick={() => onIncrement && onIncrement(product)}
              aria-label={`Increase ${name} quantity`}
            >
              +
            </button>
          </div>
        ) : (
          <Button size="sm" variant="outline" onClick={() => onAdd && onAdd(product)}>
            Add
          </Button>
        )}
      </div>
    </article>
  );
}

export default ProductCard;
