import AppShell from '@/components/layout/AppShell';
import ProfileView from '@/components/profile/ProfileView';

// ============================================
// PROFILE ROUTE PAGE
// ============================================

export default function Profile() {
  return (
    <AppShell
      title="My Profile"
      subtitle="Manage your personal details"
    >
      <ProfileView />
    </AppShell>
  );
}
