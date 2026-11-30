import type { Metadata } from 'next';

import '@/components/styles/globals.css';

// ============================================
// METADATA
// ============================================

export const metadata: Metadata = {
  title: 'Sweety – Blood Glucose Tracker',
  description: 'Track your blood glucose readings and reports',
};

// ============================================
// ROOT LAYOUT COMPONENT
// ============================================

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
