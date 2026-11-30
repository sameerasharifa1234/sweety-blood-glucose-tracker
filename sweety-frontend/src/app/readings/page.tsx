import AppShell from '@/components/layout/AppShell';
import ReadingManager from '@/components/readings/ReadingManager';

// ============================================
// READINGS ROUTE PAGE
// ============================================

export default function Readings() {
  return (
    <AppShell
      title="My Glucose Readings"
      subtitle="View, filter, and manage all your logged blood sugar entries."
    >
      <ReadingManager />
    </AppShell>
  );
}
