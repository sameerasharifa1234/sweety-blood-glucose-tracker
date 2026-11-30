'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  Activity,
  LayoutDashboard,
  Droplet,
  ChartNoAxesColumnIncreasing,
  UserRound,
  LogOut,
  Menu,
  Bell,
  CalendarDays,
  AlertCircle,
  AlertTriangle,
  Clock,
  Sparkles,
  Check,
  CheckCheck,
} from 'lucide-react';

import Logo from '@/components/common/Logo';
import { clearAuth, getUser } from '@/lib/storage';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  syncBackendNotifications,
  type AppNotification,
} from '@/lib/notifications';
import { authApi, userApi } from '@/lib/api';

// ============================================
// NAVIGATION CONFIGURATION
// ============================================

const nav = [
  { href: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/readings', label: 'My Readings', Icon: Droplet },
  { href: '/reports', label: 'Reports', Icon: ChartNoAxesColumnIncreasing },
  { href: '/profile', label: 'Profile', Icon: UserRound },
];

// ============================================
// APP SHELL COMPONENT
// ============================================

export default function AppShell({
  children,
  title,
  subtitle,
  dashboardTab = 'dashboard',
  onDashboardTabChange,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  dashboardTab?: 'dashboard' | 'calendar';
  onDashboardTabChange?: (tab: 'dashboard' | 'calendar') => void;
}) {
  const path = usePathname();

  // Sidebar Drawer & User State
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<{ name: string; email: string; avatar?: string }>({
    name: '',
    email: '',
  });

  // Notifications State
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setUser(getUser());
    setNotifications(getNotifications());

    // Sync fresh notifications and user profile from Backend API
    syncBackendNotifications();
    userApi.getProfile().then((res) => {
      if (res.success && res.data) {
        const currentLocal = getUser();
        const resolvedAvatar = res.data.avatar || currentLocal.avatar;
        setUser({
          name: res.data.name || currentLocal.name,
          email: res.data.email || currentLocal.email,
          avatar: resolvedAvatar,
        });
      }
    });

    const handleUserUpdate = () => {
      setUser(getUser());
    };

    const handleNotifUpdate = () => {
      setNotifications(getNotifications());
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };

    window.addEventListener('sweety_user_changed', handleUserUpdate);
    window.addEventListener('sweety_notifications_changed', handleNotifUpdate);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.removeEventListener('sweety_user_changed', handleUserUpdate);
      window.removeEventListener('sweety_notifications_changed', handleNotifUpdate);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  function handleLogout() {
    authApi.logout();
    clearAuth();
    window.location.href = '/';
  }

  // Page headers
  const isDashboard = path === '/dashboard';
  const isReadings = path === '/readings';
  const isReports = path === '/reports';
  const isProfile = path === '/profile';

  const displayName = user.name
    ? user.name.charAt(0).toUpperCase() + user.name.slice(1)
    : 'User';

  const headerTitle = isDashboard
    ? `Welcome, ${displayName}`
    : isReadings
      ? 'My Glucose Readings'
      : isReports
        ? 'Glucose Reports & Trends'
        : isProfile
          ? 'My Profile'
          : title;

  const headerSubtitle = isDashboard
    ? 'Track your daily sugar levels and stay in range.'
    : isReadings
      ? 'View, filter, and manage all your logged blood sugar entries.'
      : isReports
        ? 'Analyze your blood sugar patterns, averages, and time-in-range progress.'
        : isProfile
          ? 'Manage your personal details'
          : subtitle;

  // ============================================
  // UI
  // ============================================

  return (
    <div className="min-h-screen bg-[#f5f9ff]">
      {/* ================================== */}
      {/* SIDEBAR NAVIGATION */}
      {/* ================================== */}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-60 flex-col border-r border-blue-100 bg-white px-4 py-6 transition-transform lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        {/* Brand Logo */}
        <div className="mb-10 flex justify-center">
          <Logo />
        </div>

        {/* Navigation Links */}
        <nav className="space-y-2">
          {nav.map(({ href, label, Icon }) => {
            const isActive = path === href;

            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-4 rounded-xl px-4 py-3 font-semibold transition-colors ${isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                  : 'text-slate-600 hover:bg-blue-50'
                  }`}
              >
                <Icon size={21} />
                {label}
              </Link>
            );
          })}

          {/* Logout Button */}
          <button
            type="button"
            suppressHydrationWarning
            onClick={handleLogout}
            className="flex w-full items-center gap-4 rounded-xl px-4 py-3 font-semibold text-slate-600 hover:bg-red-50 hover:text-red-600 transition-colors"
          >
            <LogOut size={21} />
            Logout
          </button>
        </nav>

        {/* Motivational Banner */}
        <div className="mt-auto rounded-2xl bg-gradient-to-br from-sky-50 to-teal-50 p-5 text-center">
          <HeartIcon />
          <p className="mt-2 font-bold text-blue-700">
            Stay Healthy<br />
            Live Better
          </p>
        </div>
      </aside>

      {/* Mobile Backdrop */}
      {open && (
        <button
          aria-label="Close menu"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
        />
      )}

      {/* ================================== */}
      {/* MAIN CONTENT AREA */}
      {/* ================================== */}

      <div className="lg:pl-60">
        {/* Top Navbar */}
        <header className="sticky top-0 z-20 flex h-[74px] items-center justify-between border-b border-blue-100 bg-white/95 px-5 backdrop-blur">
          {/* Left: Mobile Toggle & Page Title */}
          <div className="flex items-center gap-3 sm:gap-4">
            <button
              className="text-slate-600 lg:hidden"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu />
            </button>

            <div>
              <h1 className="text-base sm:text-lg lg:text-xl font-bold text-ink leading-tight">
                {headerTitle}
              </h1>

              {headerSubtitle && (
                <p className="hidden sm:block text-xs text-slate-500 font-normal mt-0.5">
                  {headerSubtitle}
                </p>
              )}
            </div>
          </div>

          {/* Right: Date/Tab Toggle, Notifications & User Avatar */}
          <div className="flex items-center gap-3 sm:gap-4">
            {isDashboard && (
              <div className="flex items-center rounded-xl bg-slate-100/90 p-1 border border-slate-200/80">
                <button
                  type="button"
                  onClick={() => onDashboardTabChange?.('dashboard')}
                  className={`flex items-center justify-center rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${dashboardTab === 'dashboard'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                  title="Dashboard View"
                  aria-label="Dashboard View"
                >
                  <LayoutDashboard size={16} />
                </button>

                <button
                  type="button"
                  onClick={() => onDashboardTabChange?.('calendar')}
                  className={`flex items-center justify-center rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${dashboardTab === 'calendar'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                  title="Calendar View"
                  aria-label="Calendar View"
                >
                  <CalendarDays size={16} />
                </button>
              </div>
            )}

            {/* Notifications Bell & Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => setNotifOpen(!notifOpen)}
                className={`relative rounded-xl p-2 transition-colors ${notifOpen
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-slate-600 hover:bg-slate-100'
                  }`}
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell size={21} />
                {unreadCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-ink text-sm sm:text-base">
                        Notifications
                      </h3>
                      {unreadCount > 0 && (
                        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                          {unreadCount} new
                        </span>
                      )}
                    </div>

                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => markAllAsRead()}
                        className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                      >
                        <CheckCheck size={14} />
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* Notifications List */}
                  <div className="mt-3 space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
                    {notifications.length > 0 ? (
                      notifications.map((n) => {
                        const isAlert = n.type === 'alert';
                        const isWarning = n.type === 'warning';
                        const isReminder = n.type === 'reminder';

                        return (
                          <div
                            key={n.id}
                            onClick={() => markAsRead(n.id)}
                            className={`group relative flex items-start gap-3 rounded-xl p-3 cursor-pointer transition-all border ${!n.read
                              ? isAlert
                                ? 'bg-rose-50/70 border-rose-200/80 shadow-xs'
                                : isWarning
                                  ? 'bg-amber-50/70 border-amber-200/80'
                                  : 'bg-blue-50/70 border-blue-200/80'
                              : 'bg-slate-50/60 border-slate-100 hover:bg-slate-100/70'
                              }`}
                          >
                            <div
                              className={`mt-0.5 rounded-lg p-2 ${isAlert
                                ? 'bg-rose-100 text-rose-600'
                                : isWarning
                                  ? 'bg-amber-100 text-amber-600'
                                  : isReminder
                                    ? 'bg-blue-100 text-blue-600'
                                    : 'bg-emerald-100 text-emerald-600'
                                }`}
                            >
                              {isAlert ? (
                                <AlertCircle size={16} />
                              ) : isWarning ? (
                                <AlertTriangle size={16} />
                              ) : isReminder ? (
                                <Clock size={16} />
                              ) : (
                                <Sparkles size={16} />
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <p
                                  className={`text-xs font-bold truncate ${!n.read ? 'text-ink' : 'text-slate-700'
                                    }`}
                                >
                                  {n.title}
                                </p>
                                <span className="text-[10px] text-slate-400 shrink-0 ml-1">
                                  {n.time}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                                {n.message}
                              </p>
                            </div>

                            {!n.read && (
                              <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-600 shrink-0" />
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <p className="py-8 text-center text-xs text-slate-400">
                        No notifications at the moment
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full overflow-hidden bg-sky-100 font-bold text-blue-700 shadow-xs">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name || 'User'}
                    className="h-full w-full object-cover"
                  />
                ) : user.name ? (
                  user.name.charAt(0).toUpperCase()
                ) : (
                  'U'
                )}
              </div>

              <span className="hidden font-semibold sm:block text-ink">
                {user.name}
              </span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-4 sm:p-6 lg:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}

// ============================================
// HELPER COMPONENTS
// ============================================

function HeartIcon() {
  return <Activity className="mx-auto text-teal-500" size={34} />;
}
