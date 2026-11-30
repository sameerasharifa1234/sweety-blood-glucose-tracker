import { HeartPulse } from 'lucide-react';

// ============================================
// BRAND LOGO COMPONENT
// ============================================

export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      {/* Icon Badge */}
      <div
        className={`brand-gradient flex items-center justify-center rounded-xl text-white shadow-md ${
          compact ? 'h-10 w-10' : 'h-12 w-12'
        }`}
      >
        <HeartPulse size={compact ? 24 : 30} />
      </div>

      {/* Brand Text */}
      <div>
        <div
          className={`font-extrabold tracking-tight text-blue-600 leading-tight ${
            compact ? 'text-2xl' : 'text-3xl'
          }`}
        >
          Sweety
        </div>
        <div
          className={`font-semibold text-slate-700 ${
            compact ? 'text-xs' : 'text-sm'
          }`}
        >
          Blood Glucose Tracker
        </div>
      </div>
    </div>
  );
}
