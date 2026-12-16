import AdminAuthGuard from '../../../routes/AdminAuthGuard';
import AdminLayout from '../../../layouts/AdminLayout';

export default function AdminProtectedLayout({ children }) {
  return (
    <AdminAuthGuard>
      <AdminLayout>{children}</AdminLayout>
    </AdminAuthGuard>
  );
}
