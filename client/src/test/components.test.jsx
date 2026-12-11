import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import Badge from '../components/common/Badge';
import Input from '../components/common/Input';
import PageHeader from '../components/common/PageHeader';
import StatCard from '../components/common/StatCard';
import { ROLES, ROLE_LINKS } from '../constants/roles';

describe('Role Constants', () => {
  it('defines all four required user roles and non-empty navigation links', () => {
    expect(Object.values(ROLES)).toEqual(['customer', 'admin', 'shopkeeper', 'delivery']);

    Object.values(ROLES).forEach((role) => {
      expect(Array.isArray(ROLE_LINKS[role])).toBe(true);
      expect(ROLE_LINKS[role].length).toBeGreaterThan(0);
      ROLE_LINKS[role].forEach((item) => {
        expect(item.label).toBeTruthy();
        expect(item.to.startsWith('/')).toBe(true);
      });
    });
  });
});

describe('Common Reusable Components', () => {
  it('renders Button variants, sizes, disabled state, and handles clicks', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button variant="outline" size="sm" fullWidth onClick={onClick}>
        Add Item
      </Button>
    );

    const btn = screen.getByRole('button', { name: 'Add Item' });
    expect(btn).toHaveClass('btn', 'btn-outline', 'btn-sm', 'btn-full');
    expect(btn).toHaveAttribute('type', 'button');

    await user.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('prevents click handler when Button is disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button disabled onClick={onClick}>
        Place Order
      </Button>
    );

    const btn = screen.getByRole('button', { name: 'Place Order' });
    expect(btn).toBeDisabled();
    await user.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('renders Card with optional title, subtitle, and children', () => {
    const { rerender } = render(
      <Card title="Order Summary" subtitle="Review totals">
        <p>Items inside</p>
      </Card>
    );

    expect(screen.getByRole('heading', { name: 'Order Summary' })).toBeInTheDocument();
    expect(screen.getByText('Review totals')).toBeInTheDocument();
    expect(screen.getByText('Items inside')).toBeInTheDocument();

    rerender(
      <Card>
        <span>Plain body</span>
      </Card>
    );
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.getByText('Plain body')).toBeInTheDocument();
  });

  it('renders Badge with expected semantic variant classes', () => {
    render(
      <div>
        <Badge variant="success">In Stock</Badge>
        <Badge variant="warning">Low Stock</Badge>
        <Badge variant="danger">Rejected</Badge>
        <Badge variant="info">Placed</Badge>
        <Badge>Default</Badge>
      </div>
    );

    expect(screen.getByText('In Stock')).toHaveClass('badge', 'badge-success');
    expect(screen.getByText('Low Stock')).toHaveClass('badge', 'badge-warning');
    expect(screen.getByText('Rejected')).toHaveClass('badge', 'badge-danger');
    expect(screen.getByText('Placed')).toHaveClass('badge', 'badge-info');
    expect(screen.getByText('Default')).toHaveClass('badge', 'badge-neutral');
  });

  it('renders Input with accessible label, error message, and value updates', async () => {
    const user = userEvent.setup();
    render(
      <Input
        id="email-field"
        label="Email Address"
        placeholder="user@example.com"
        error="Email is required"
      />
    );

    const input = screen.getByLabelText('Email Address');
    expect(input).toHaveAttribute('placeholder', 'user@example.com');
    expect(screen.getByText('Email is required')).toBeInTheDocument();

    await user.type(input, 'test@freshcart.in');
    expect(input).toHaveValue('test@freshcart.in');
  });

  it('renders PageHeader with title, subtitle, and actions', () => {
    render(
      <PageHeader
        title="Master Catalog"
        subtitle="Manage common products"
        actions={<Button>Add Product</Button>}
      />
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Master Catalog' })).toBeInTheDocument();
    expect(screen.getByText('Manage common products')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Product' })).toBeInTheDocument();
  });

  it('renders StatCard with label, value, and optional hint', () => {
    render(<StatCard label="Total Earnings" value="₹1,250" hint="Completed orders" />);

    expect(screen.getByText('Total Earnings')).toBeInTheDocument();
    expect(screen.getByText('₹1,250')).toBeInTheDocument();
    expect(screen.getByText('Completed orders')).toBeInTheDocument();
  });
});
