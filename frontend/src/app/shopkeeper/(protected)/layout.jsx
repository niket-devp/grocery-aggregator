import ShopAccessGuard from '../../../routes/ShopAccessGuard';
import { ShopkeeperProvider } from '../../../context/ShopkeeperContext';
import ShopkeeperLayout from '../../../layouts/ShopkeeperLayout';

export default function ShopkeeperProtectedLayout({ children }) {
  return (
    <ShopAccessGuard>
      <ShopkeeperProvider>
        <ShopkeeperLayout>{children}</ShopkeeperLayout>
      </ShopkeeperProvider>
    </ShopAccessGuard>
  );
}
