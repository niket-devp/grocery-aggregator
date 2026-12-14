import { Link } from 'react-router-dom';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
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

  const isOutOfStock = stock <= 0;
  const stockStatus = isOutOfStock ? 'out_of_stock' : stock <= 5 ? 'low_stock' : 'in_stock';
  const stockLabel = isOutOfStock ? 'Out of stock' : stock <= 5 ? `Only ${stock} left` : 'In stock';

  const mediaContent = (
    <div className="product-card-media">
      {discountPercent > 0 && (
        <span className="product-card-discount">{discountPercent}% OFF</span>
      )}
      {imageUrl ? (
        <img src={imageUrl} alt={name} />
      ) : (
        <span aria-hidden="true">{emoji}</span>
      )}
    </div>
  );

  return (
    <article className="product-card">
      {detailPath ? <Link to={detailPath}>{mediaContent}</Link> : mediaContent}

      <div className="product-card-meta">
        <span className="product-card-unit">{unit}</span>
        <StatusBadge status={stockStatus}>{stockLabel}</StatusBadge>
      </div>

      <div>
        <h3 className="product-card-title">
          {detailPath ? <Link to={detailPath}>{name}</Link> : name}
        </h3>
        {shopName && <p className="product-card-shop">{shopName}</p>}
      </div>

      {typeof rating === 'number' && (
        <span className="product-card-rating" aria-label={`Rated ${rating} out of 5`}>
          ★ {rating.toFixed(1)}
        </span>
      )}

      <div className="product-card-footer">
        <div className="product-card-pricing">
          <span className="product-card-price">₹{price}</span>
          {mrp && mrp > price && <span className="product-card-mrp">₹{mrp}</span>}
        </div>

        {isOutOfStock ? (
          <Button
            size="sm"
            variant={isNotified ? 'secondary' : 'outline'}
            disabled={isNotified}
            onClick={() => onNotify && onNotify(product)}
          >
            {isNotified ? 'Notified' : 'Notify Me'}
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
            <span>{quantity}</span>
            <button
              type="button"
              onClick={() => onIncrement && onIncrement(product)}
              aria-label={`Increase ${name} quantity`}
            >
              +
            </button>
          </div>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => onAdd && onAdd(product)}
          >
            Add
          </Button>
        )}
      </div>
    </article>
  );
}

export default ProductCard;
