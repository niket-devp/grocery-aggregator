import { Navigate, Outlet } from 'react-router-dom';
import { useAdmin } from '../context/AdminContext';

function AdminAuthGuard() {
  const admin = useAdmin();

  if (!admin?.isAdminAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}

export default AdminAuthGuard;
