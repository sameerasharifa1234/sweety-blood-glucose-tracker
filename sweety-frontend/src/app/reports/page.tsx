import AppShell from '@/components/layout/AppShell';
import ReportsView from '@/components/reports/ReportsView';

// ============================================
// REPORTS ROUTE PAGE
// ============================================

export default function Reports() {
  return (
    <AppShell
      title="Glucose Reports & Trends"
      subtitle="Analyze your blood sugar patterns, averages, and time-in-range progress."
    >
      <ReportsView />
    </AppShell>
  );
}
