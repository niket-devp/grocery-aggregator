import './globals.css';
import Providers from './Providers';

export const metadata = {
  title: 'FreshCart — Fresh Groceries Delivered Fast',
  description:
    'FreshCart multi-vendor grocery aggregator platform for customers, local stores, delivery partners, and admins.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
