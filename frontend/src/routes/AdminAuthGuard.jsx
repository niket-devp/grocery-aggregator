'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAdmin } from '../context/AdminContext';

function AdminAuthGuard({ children }) {
  const router = useRouter();
  const admin = useAdmin();

  useEffect(() => {
    if (!admin?.isAdminAuthenticated) {
      router.replace('/admin/login');
    }
  }, [admin?.isAdminAuthenticated, router]);

  if (!admin?.isAdminAuthenticated) {
    return null;
  }

  return children;
}

export default AdminAuthGuard;
