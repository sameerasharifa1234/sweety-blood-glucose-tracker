'use client';

import { useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import DashboardView from '@/components/dashboard/DashboardView';

// ============================================
// DASHBOARD ROUTE PAGE
// ============================================

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'calendar'>('dashboard');

  return (
    <AppShell
      title="Dashboard"
      subtitle="Track your daily sugar levels and stay in range."
      dashboardTab={activeTab}
      onDashboardTabChange={setActiveTab}
    >
      <DashboardView activeTab={activeTab} onTabChange={setActiveTab} />
    </AppShell>
  );
}
