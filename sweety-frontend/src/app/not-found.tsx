import Link from 'next/link';

// ============================================
// NOT FOUND PAGE COMPONENT
// ============================================

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md rounded-2xl bg-white p-8 shadow-sm border border-slate-100">
        <h2 className="text-2xl font-bold text-ink">Page Not Found</h2>
        <p className="mt-2 text-sm text-slate-500">
          The page you are looking for does not exist or has been moved.
        </p>
        <Link
          href="/"
          className="btn-primary mt-6 inline-flex items-center justify-center"
        >
          Return Home
        </Link>
      </div>
    </main>
  );
}
