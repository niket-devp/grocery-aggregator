'use client';

import { ThemeProvider } from '../context/ThemeContext';
import { ShopAccessProvider } from '../context/ShopAccessContext';
import { AdminProvider } from '../context/AdminContext';
import { DeliveryProvider } from '../context/DeliveryContext';

export default function Providers({ children }) {
  return (
    <ThemeProvider>
      <ShopAccessProvider>
        <AdminProvider>
          <DeliveryProvider>{children}</DeliveryProvider>
        </AdminProvider>
      </ShopAccessProvider>
    </ThemeProvider>
  );
}
