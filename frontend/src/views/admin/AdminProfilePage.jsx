'use client';

import PageHeader from '../../components/common/PageHeader';
import ProfilePanel from '../../components/domain/ProfilePanel';
import { useAdmin } from '../../context/AdminContext';

function AdminProfilePage() {
  const { adminUser, isAdminAuthenticated, updateAdminProfile, changeAdminPassword, logoutAdmin } =
    useAdmin();

  return (
    <div className="stack-lg">
      <PageHeader
        title="Admin Profile"
        subtitle="Manage administrator profile details, notifications, and account security."
      />

      <ProfilePanel
        profile={adminUser}
        role="admin"
        isAuthenticated={isAdminAuthenticated}
        loginPath="/admin/login"
        onSaveProfile={(payload) => updateAdminProfile(payload)}
        onChangePassword={changeAdminPassword}
        onToggleNotifications={(checked) =>
          updateAdminProfile({ notificationsEnabled: checked })
        }
        onLogout={logoutAdmin}
      />
    </div>
  );
}

export default AdminProfilePage;
