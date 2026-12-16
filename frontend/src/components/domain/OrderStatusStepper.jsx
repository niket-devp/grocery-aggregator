'use client';

import {
  ORDER_STATUS_STEPS,
  REPLACE_STATUS_STEPS,
  RETURN_STATUS_STEPS,
} from '../../context/CustomerContext';
import { CheckIcon } from '../common/Icons';
import './OrderStatusStepper.css';

const STEP_LABELS = {
  placed: 'Order Placed',
  accepted: 'Shop Accepted',
  packed: 'Packed',
  picked_up: 'Picked Up',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  return_requested: 'Return Requested',
  return_approved: 'Return Approved',
  returned: 'Returned',
  replace_requested: 'Replace Requested',
  replace_approved: 'Replace Approved',
  replaced: 'Replaced',
};

function getStepsForStatus(status) {
  if (RETURN_STATUS_STEPS.includes(status) && status !== 'delivered') {
    return RETURN_STATUS_STEPS;
  }
  if (REPLACE_STATUS_STEPS.includes(status) && status !== 'delivered') {
    return REPLACE_STATUS_STEPS;
  }
  return ORDER_STATUS_STEPS;
}

function OrderStatusStepper({ currentStatus = 'placed' }) {
  const steps = getStepsForStatus(currentStatus);
  const currentIndex = steps.indexOf(currentStatus);
  const isTerminal =
    currentStatus === 'delivered' ||
    currentStatus === 'returned' ||
    currentStatus === 'replaced';

  return (
    <ol className="order-stepper" aria-label="Order status progress">
      {steps.map((step, index) => {
        const isDone = index < currentIndex || (isTerminal && index === currentIndex);
        const isCurrent = index === currentIndex && !isTerminal;
        const stateClass = isDone ? 'is-done' : isCurrent ? 'is-current' : '';

        return (
          <li
            key={step}
            className={`order-step ${stateClass}`.trim()}
            aria-current={isCurrent ? 'step' : undefined}
          >
            <span className="order-step-dot" aria-hidden="true">
              {isDone ? <CheckIcon size={13} /> : index + 1}
            </span>
            <span>{STEP_LABELS[step]}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default OrderStatusStepper;
