import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Button from '../components/common/Button';
import Card from '../components/common/Card';
import StatusBadge from '../components/common/StatusBadge';
import Input from '../components/common/Input';
import Dropdown from '../components/common/Dropdown';
import SearchBar from '../components/common/SearchBar';
import PageHeader from '../components/common/PageHeader';
import StatCard from '../components/common/StatCard';
import DataTable from '../components/common/DataTable';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Notification from '../components/common/Notification';
import Pagination from '../components/common/Pagination';
import LoadingIndicator from '../components/common/LoadingIndicator';
import EmptyState from '../components/common/EmptyState';
import ProductCard from '../components/domain/ProductCard';
import CategoryCard from '../components/domain/CategoryCard';
import NotificationTypeCard from '../components/domain/NotificationTypeCard';
import RatingStars from '../components/common/RatingStars';
import OrderStatusStepper from '../components/domain/OrderStatusStepper';
import BarChart from '../components/common/BarChart';
import ThemeToggle from '../components/common/ThemeToggle';
import { ThemeProvider } from '../context/ThemeContext';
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

describe('Form & Action Components', () => {
  it('renders Button variants, loading state, disabled state, and handles clicks', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    const { rerender } = render(
      <Button variant="outline" size="sm" fullWidth onClick={onClick}>
        Add Item
      </Button>
    );

    const btn = screen.getByRole('button', { name: 'Add Item' });
    expect(btn).toHaveClass('btn', 'btn-outline', 'btn-sm', 'btn-full');
    await user.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(
      <Button loading onClick={onClick}>
        Saving
      </Button>
    );
    const loadingBtn = screen.getByRole('button', { name: 'Saving' });
    expect(loadingBtn).toBeDisabled();
    expect(loadingBtn).toHaveAttribute('aria-busy', 'true');
  });

  it('renders Input with accessible label, helperText, error alert, and typing', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Input
        label="Email Address"
        helperText="We will never share your email"
        required
        placeholder="user@example.com"
      />
    );

    const input = screen.getByLabelText(/Email Address/);
    expect(input).toBeRequired();
    expect(screen.getByText('We will never share your email')).toBeInTheDocument();

    await user.type(input, 'test@freshcart.in');
    expect(input).toHaveValue('test@freshcart.in');

    rerender(<Input label="Email Address" error="Email is required" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Email is required');
    expect(screen.getByLabelText('Email Address')).toHaveAttribute('aria-invalid', 'true');
  });

  it('renders Dropdown with placeholder, options, error, and handles selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Dropdown
        label="Category"
        placeholder="Choose category"
        options={[
          { label: 'Dairy', value: 'dairy' },
          { label: 'Fruits', value: 'fruits' },
        ]}
        onChange={onChange}
      />
    );

    const select = screen.getByLabelText('Category');
    await user.selectOptions(select, 'dairy');
    expect(select).toHaveValue('dairy');
    expect(onChange).toHaveBeenCalled();
  });

  it('renders SearchBar with typing, clear button, and submit handler', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onSearch = vi.fn();

    const { rerender } = render(
      <SearchBar value="" onChange={onChange} onSearch={onSearch} showSubmitButton />
    );

    const searchbox = screen.getByRole('searchbox');
    expect(searchbox).toHaveAttribute('type', 'text');
    await user.type(searchbox, 'Milk');
    expect(onChange).toHaveBeenCalled();

    rerender(
      <SearchBar value="Milk" onChange={onChange} onSearch={onSearch} showSubmitButton />
    );
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(onSearch).toHaveBeenCalledWith('Milk');

    const clearButtons = screen.getAllByRole('button', { name: 'Clear search' });
    expect(clearButtons).toHaveLength(1);
    await user.click(clearButtons[0]);
    expect(onChange).toHaveBeenCalledWith('');
  });
});

describe('Display & Feedback Components', () => {
  it('renders Card, PageHeader, and StatCard', () => {
    render(
      <div>
        <PageHeader title="Catalog" subtitle="All items" actions={<Button>New</Button>} />
        <StatCard label="Revenue" value="₹5,000" hint="Today" />
        <Card title="Summary" subtitle="Details">
          <p>Body</p>
        </Card>
      </div>
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Catalog' })).toBeInTheDocument();
    expect(screen.getByText('Revenue')).toBeInTheDocument();
    expect(screen.getByText('₹5,000')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Summary' })).toBeInTheDocument();
  });

  it('renders StatusBadge with auto status mapping and explicit variants', () => {
    render(
      <div>
        <StatusBadge status="delivered" />
        <StatusBadge status="inactive" />
        <StatusBadge status="low_stock" />
        <StatusBadge status="rejected" />
        <StatusBadge status="return_requested" />
        <StatusBadge status="replace_approved" />
        <StatusBadge status="replaced" />
        <StatusBadge variant="info">Placed</StatusBadge>
      </div>
    );

    expect(screen.getByText('delivered')).toHaveClass('badge', 'badge-success');
    expect(screen.getByText('inactive')).toHaveClass('badge', 'badge-danger');
    expect(screen.getByText('low stock')).toHaveClass('badge', 'badge-warning');
    expect(screen.getByText('rejected')).toHaveClass('badge', 'badge-danger');
    expect(screen.getByText('return requested')).toHaveClass('badge', 'badge-warning');
    expect(screen.getByText('replace approved')).toHaveClass('badge', 'badge-info');
    expect(screen.getByText('replaced')).toHaveClass('badge', 'badge-success');
    expect(screen.getByText('Placed')).toHaveClass('badge', 'badge-info');
  });

  it('renders Notification with semantic ARIA role and dismiss action', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    const { rerender } = render(
      <Notification
        variant="warning"
        title="Low Stock"
        message="Only 3 units left"
        timestamp="Just now"
        onDismiss={onDismiss}
      />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Low Stock')).toBeInTheDocument();
    expect(screen.getByText('Just now')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);

    rerender(<Notification variant="info" title="Order Updated" message="Packed" />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('shows the notification delete action only after the notification is read', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const notif = { id: 'notif-1', title: 'Order update', message: 'Your order is ready.' };
    const { rerender } = render(
      <NotificationTypeCard notif={{ ...notif, read: false }} onDismiss={onDismiss} />
    );

    expect(screen.queryByRole('button', { name: 'Dismiss notification' })).not.toBeInTheDocument();

    rerender(<NotificationTypeCard notif={{ ...notif, read: true }} onDismiss={onDismiss} />);
    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('renders LoadingIndicator and EmptyState', () => {
    render(
      <div>
        <LoadingIndicator label="Fetching products..." size="lg" fullWidth />
        <EmptyState
          title="No orders"
          description="Place your first order"
          action={<Button>Shop Now</Button>}
        />
      </div>
    );

    expect(screen.getByRole('status')).toHaveTextContent('Fetching products...');
    expect(screen.getByRole('heading', { name: 'No orders' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Shop Now' })).toBeInTheDocument();
  });
});

describe('DataTable, Pagination, Modal, and ConfirmDialog', () => {
  const columns = [
    { key: 'name', header: 'Product', sortable: true },
    { key: 'stock', header: 'Stock', sortable: true, align: 'right' },
  ];

  const rows = [
    { id: 1, name: 'Bananas', stock: 12 },
    { id: 2, name: 'Apples', stock: 4 },
  ];

  it('renders DataTable rows, supports sorting, loading, and empty states', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<DataTable columns={columns} data={rows} />);

    expect(screen.getByRole('table')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Product' }));
    const cells = screen.getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('Apples');

    rerender(<DataTable columns={columns} data={[]} loading />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading table data...');

    rerender(<DataTable columns={columns} data={[]} emptyTitle="No inventory" />);
    expect(screen.getByRole('heading', { name: 'No inventory' })).toBeInTheDocument();
  });

  it('renders Pagination and triggers page changes', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();

    render(
      <Pagination currentPage={2} totalPages={3} totalItems={30} onPageChange={onPageChange} />
    );

    expect(screen.getByText('Page 2 of 3 (30 items)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2' })).toHaveAttribute('aria-current', 'page');

    await user.click(screen.getByRole('button', { name: 'Prev' }));
    expect(onPageChange).toHaveBeenCalledWith(1);

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('renders Modal with Escape/close handling and ConfirmDialog actions', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    const { rerender } = render(
      <Modal isOpen onClose={onClose} title="Edit Product">
        <p>Modal content</p>
      </Modal>
    );

    expect(screen.getByRole('dialog')).toHaveAttribute('aria-modal', 'true');
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(
      <ConfirmDialog
        isOpen
        title="Delete Item"
        message="Confirm deletion?"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe('Domain Grocery Cards', () => {
  it('renders ProductCard with add/stepper controls and out-of-stock state', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    const onIncrement = vi.fn();
    const onDecrement = vi.fn();
    const onNotify = vi.fn();

    const product = {
      id: 'p1',
      name: 'Fresh Milk',
      unit: '1 L',
      price: 60,
      mrp: 70,
      discountPercent: 14,
      rating: 4.6,
      stock: 10,
      shopName: 'City Mart',
    };

    const { rerender } = render(
      <ProductCard product={product} quantity={0} onAdd={onAdd} />
    );

    expect(screen.getByText('14% OFF')).toBeInTheDocument();
    expect(screen.getByText('₹60')).toBeInTheDocument();
    expect(screen.getByText('₹70')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect(onAdd).toHaveBeenCalledWith(product);

    rerender(
      <ProductCard
        product={product}
        quantity={2}
        onIncrement={onIncrement}
        onDecrement={onDecrement}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Increase Fresh Milk quantity' }));
    await user.click(screen.getByRole('button', { name: 'Decrease Fresh Milk quantity' }));
    expect(onIncrement).toHaveBeenCalledWith(product);
    expect(onDecrement).toHaveBeenCalledWith(product);

    rerender(
      <ProductCard product={{ ...product, stock: 0 }} quantity={0} onNotify={onNotify} />
    );
    const notifyBtn = screen.getByRole('button', { name: 'Notify Me' });
    expect(notifyBtn).toBeEnabled();
    await user.click(notifyBtn);
    expect(onNotify).toHaveBeenCalledWith({ ...product, stock: 0 });

    rerender(
      <ProductCard
        product={{ ...product, stock: 0 }}
        quantity={0}
        onNotify={onNotify}
        isNotified
      />
    );
    expect(screen.getByRole('button', { name: 'Notified' })).toBeDisabled();
  });

  it('renders CategoryCard with active state and click handler', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const category = { id: 'dairy', name: 'Dairy & Bakery', icon: '🥛', itemCount: 28 };

    render(<CategoryCard category={category} active onSelect={onSelect} />);

    const btn = screen.getByRole('button', { name: /Dairy & Bakery/ });
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('28 items')).toBeInTheDocument();

    await user.click(btn);
    expect(onSelect).toHaveBeenCalledWith(category);
  });

  it('renders RatingStars interactively and OrderStatusStepper progress', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <div>
        <RatingStars value={3} onChange={onChange} />
        <OrderStatusStepper currentStatus="packed" />
      </div>
    );

    await user.click(screen.getByRole('radio', { name: '5 stars' }));
    expect(onChange).toHaveBeenCalledWith(5);

    const packedStep = screen.getByText('Packed').closest('li');
    expect(packedStep).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText('Order Placed').closest('li')).toHaveClass('is-done');
  });

  it('renders BarChart with formatted values and empty fallback', () => {
    const { rerender } = render(
      <BarChart
        data={[
          { label: 'Shop A', value: 1200 },
          { label: 'Shop B', value: 600 },
        ]}
        valueFormatter={(v) => `₹${v}`}
      />
    );

    expect(screen.getByRole('img', { name: 'Bar chart' })).toBeInTheDocument();
    expect(screen.getByText('₹1200')).toBeInTheDocument();

    rerender(<BarChart data={[]} />);
    expect(screen.getByRole('heading', { name: 'No chart data' })).toBeInTheDocument();
  });
});

describe('Theme Switching', () => {
  it('toggles light and dark theme on document root and persists choice', async () => {
    const user = userEvent.setup();
    window.localStorage.clear();

    render(
      <ThemeProvider defaultTheme="light">
        <ThemeToggle />
      </ThemeProvider>
    );

    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    const toggleBtn = screen.getByRole('button', { name: 'Switch to dark theme' });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggleBtn);

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(window.localStorage.getItem('freshcart-theme')).toBe('dark');
    expect(
      screen.getByRole('button', { name: 'Switch to light theme' })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('toggles cleanly from persisted dark mode to light mode and back without reverting', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('freshcart-theme', 'dark');

    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>
    );

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    await user.click(screen.getByRole('button', { name: 'Switch to light theme' }));

    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(window.localStorage.getItem('freshcart-theme')).toBe('light');

    await user.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(window.localStorage.getItem('freshcart-theme')).toBe('dark');
  });
});
