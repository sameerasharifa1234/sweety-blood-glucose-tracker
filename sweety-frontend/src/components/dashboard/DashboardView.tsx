'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import {
  Droplet,
  Trophy,
  ArrowDown,
  ChartNoAxesColumnIncreasing,
  Activity,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Bell,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  CheckCheck,
  Check,
} from 'lucide-react';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import type { Reading } from '@/types';
import { getReadings, saveReadings } from '@/lib/storage';
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  type AppNotification,
} from '@/lib/notifications';
import { readingsApi, notificationsApi } from '@/lib/api';

// ============================================
// DASHBOARD VIEW COMPONENT
// ============================================


export default function DashboardView({
  activeTab = 'dashboard',
  onTabChange,
}: {
  activeTab?: 'dashboard' | 'calendar';
  onTabChange?: (tab: 'dashboard' | 'calendar') => void;
}) {
  // Readings Data State
  const [items, setItems] = useState<Reading[]>([]);

  // Pagination for Recent Readings
  const [readingPage, setReadingPage] = useState(1);

  // Notifications State
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Calendar State
  const [currentMonth, setCurrentMonth] = useState<Date>(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    // 1. Initial cached state
    setItems(getReadings());
    setNotifications(getNotifications());

    // 2. Fetch fresh readings from Backend API
    readingsApi.getPaginated({ page: 1, limit: 100 }).then((res) => {
      if (res.success && res.data?.readings) {
        const mapped = res.data.readings.map((br) => ({
          id: br.id,
          readingDate: br.reading_date,
          timeSlot: br.time_slot as any,
          glucoseValue: Number(br.glucose_value),
        }));
        setItems(mapped);
        saveReadings(mapped);
      }
    });

    // 3. Fetch fresh notifications from Backend API
    notificationsApi.getAll().then((res) => {
      if (res.success && res.data) {
        const mappedNotifs: AppNotification[] = res.data.map((n) => ({
          id: n.id,
          type: (n.type === 'success' ? 'info' : n.type) as any,
          title: n.title,
          message: n.message,
          time: new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read: n.is_read,
        }));
        setNotifications(mappedNotifs);
      }
    });

    const handleNotifUpdate = () => {
      setNotifications(getNotifications());
    };

    window.addEventListener('sweety_notifications_changed', handleNotifUpdate);
    return () => {
      window.removeEventListener('sweety_notifications_changed', handleNotifUpdate);
    };
  }, []);

  // Fetch monthly readings when calendar month changes
  useEffect(() => {
    if (activeTab === 'calendar') {
      const year = currentMonth.getFullYear();
      const month = currentMonth.getMonth() + 1;
      readingsApi.getCalendar(year, month).then((res) => {
        if (res.success && res.data) {
          const mapped = res.data.map((br) => ({
            id: br.id,
            readingDate: br.reading_date,
            timeSlot: br.time_slot as any,
            glucoseValue: Number(br.glucose_value),
          }));
          setItems(mapped);
          saveReadings(mapped);
        }
      });
    }
  }, [activeTab, currentMonth]);

  // ============================================
  // CALCULATIONS & STATISTICS
  // ============================================

  const vals = items.map((x) => x.glucoseValue);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  const highest = vals.length ? Math.max(...vals) : 0;
  const lowest = vals.length ? Math.min(...vals) : 0;

  // Chart data: daily averages for the latest 7 days
  const chart = Object.values(
    items.reduce<Record<string, { date: string; value: number; count: number }>>(
      (acc, r) => {
        acc[r.readingDate] ??= {
          date: new Date(r.readingDate + 'T00:00:00').toLocaleDateString(
            'en-US',
            { month: 'short', day: 'numeric' }
          ),
          value: 0,
          count: 0,
        };
        acc[r.readingDate].value += r.glucoseValue;
        acc[r.readingDate].count++;
        return acc;
      },
      {}
    )
  )
    .map((x) => ({ date: x.date, value: Math.round(x.value / x.count) }))
    .slice(-7);

  // Summary stat cards
  const cards = [
    {
      title: 'Total Readings',
      value: String(items.length),
      unit: 'readings',
      Icon: Droplet,
      bg: 'bg-sky-100',
      color: 'text-blue-600',
    },
    {
      title: 'Highest Reading',
      value: String(highest),
      unit: 'mg/dL',
      Icon: Trophy,
      bg: 'bg-emerald-100',
      color: 'text-emerald-600',
    },
    {
      title: 'Lowest Reading',
      value: String(lowest),
      unit: 'mg/dL',
      Icon: ArrowDown,
      bg: 'bg-orange-100',
      color: 'text-orange-600',
    },
    {
      title: 'Average Glucose',
      value: avg.toFixed(1),
      unit: 'mg/dL',
      Icon: ChartNoAxesColumnIncreasing,
      bg: 'bg-violet-100',
      color: 'text-violet-600',
    },
  ];

  // 3-Tier Clinical Breakdown Calculations
  const inRangeCount = vals.filter((v) => v >= 70 && v <= 180).length;
  const lowCount = vals.filter((v) => v < 70).length;
  const highCount = vals.filter((v) => v > 180).length;

  const inRangePercentage = vals.length
    ? Math.round((inRangeCount / vals.length) * 100)
    : 0;

  const lowPercentage = vals.length
    ? Math.round((lowCount / vals.length) * 100)
    : 0;

  const highPercentage = vals.length
    ? Math.round((highCount / vals.length) * 100)
    : 0;

  // ============================================
  // CALENDAR COMPUTATIONS
  // ============================================

  const calYear = currentMonth.getFullYear();
  const calMonth = currentMonth.getMonth(); // 0-indexed
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const startDayOfWeek = new Date(calYear, calMonth, 1).getDay(); // 0: Sun

  // Group readings by date string 'YYYY-MM-DD'
  const readingsByDate = items.reduce<Record<string, Reading[]>>((acc, r) => {
    if (!acc[r.readingDate]) acc[r.readingDate] = [];
    acc[r.readingDate].push(r);
    return acc;
  }, {});

  const selectedReadings = readingsByDate[selectedDate] || [];
  const selectedVals = selectedReadings.map((r) => r.glucoseValue);
  const selectedAvg = selectedVals.length
    ? Math.round(selectedVals.reduce((a, b) => a + b, 0) / selectedVals.length)
    : 0;

  const monthLabel = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    setCurrentMonth(new Date(calYear, calMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentMonth(new Date(calYear, calMonth + 1, 1));
  };

  const handleCurrentMonth = () => {
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(now.toISOString().slice(0, 10));
  };

  // ============================================
  // UI
  // ============================================

  if (activeTab === 'calendar') {
    return (
      <div className="space-y-6">
        {/* Calendar Header Control Bar */}
        <div className="panel p-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-100 p-2.5 text-blue-600">
              <CalendarIcon size={22} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-ink">{monthLabel}</h2>
              <p className="text-xs text-slate-500">
                Monthly glucose logs and daily tracking history
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5 shadow-sm">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Calendar Grid & Selected Day Details */}
        <div className="grid gap-6 xl:grid-cols-[1.8fr_1.1fr]">
          {/* Left: Interactive Monthly Grid */}
          <section className="panel p-5 sm:p-6">
            {/* Days of Week Header */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2">
              {/* Padding days before month starts */}
              {Array.from({ length: startDayOfWeek }).map((_, idx) => (
                <div
                  key={`pad-${idx}`}
                  className="min-h-[70px] sm:min-h-[88px] rounded-xl bg-slate-50/50 p-2 border border-dashed border-slate-100 opacity-40"
                />
              ))}

              {/* Days of Month */}
              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNum = idx + 1;
                const dateStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(
                  dayNum
                ).padStart(2, '0')}`;
                const dayReadings = readingsByDate[dateStr] || [];
                const isSelected = selectedDate === dateStr;
                const hasReadings = dayReadings.length > 0;

                // Color calculation based on latest reading on this day
                const dayVals = dayReadings.map((r) => r.glucoseValue);
                const dayAvg = dayVals.length
                  ? Math.round(dayVals.reduce((a, b) => a + b, 0) / dayVals.length)
                  : null;

                const isOutOfRange =
                  dayAvg !== null && (dayAvg < 70 || dayAvg > 180);

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    className={`min-h-[70px] sm:min-h-[88px] rounded-xl p-2 sm:p-2.5 text-left transition-all flex flex-col justify-between border ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/80 shadow-md ring-2 ring-blue-500/30'
                        : hasReadings
                        ? 'border-blue-100 bg-white hover:border-blue-300 hover:shadow-sm'
                        : 'border-slate-100 bg-white/70 hover:bg-slate-50/80'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`text-xs sm:text-sm font-bold ${
                          isSelected
                            ? 'text-blue-700 font-extrabold'
                            : 'text-slate-700'
                        }`}
                      >
                        {dayNum}
                      </span>
                      {hasReadings && (
                        <span
                          className={`h-2 w-2 rounded-full ${
                            isOutOfRange ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                        />
                      )}
                    </div>

                    {hasReadings ? (
                      <div className="mt-1">
                        <div
                          className={`inline-block rounded-md px-1.5 py-0.5 text-[10px] sm:text-xs font-bold ${
                            isOutOfRange
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {dayAvg}{' '}
                          <span className="hidden sm:inline font-normal text-[9px]">
                            mg/dL
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5 hidden sm:block">
                          {dayReadings.length}{' '}
                          {dayReadings.length === 1 ? 'log' : 'logs'}
                        </p>
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-300 hidden sm:block">
                        —
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Range Legend */}
            <div className="mt-6 flex flex-wrap items-center gap-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <span className="font-semibold text-slate-700">Legend:</span>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span>In Range (70–180 mg/dL)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                <span>Out of Range (&lt;70 or &gt;180)</span>
              </div>
            </div>
          </section>

          {/* Right: Selected Date Log Breakdown */}
          <section className="panel p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-ink">
                    {new Date(selectedDate + 'T00:00:00').toLocaleDateString(
                      'en-US',
                      {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      }
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {selectedReadings.length}{' '}
                    {selectedReadings.length === 1 ? 'reading' : 'readings'} recorded
                  </p>
                </div>

                {selectedVals.length > 0 && (
                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-medium">Avg</span>
                    <p className="text-lg font-extrabold text-blue-600">
                      {selectedAvg}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        mg/dL
                      </span>
                    </p>
                  </div>
                )}
              </div>

              {/* Logs List for Day */}
              <div className="mt-4 space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {selectedReadings.length > 0 ? (
                  selectedReadings.map((r) => {
                    const inRange = r.glucoseValue >= 70 && r.glucoseValue <= 180;
                    return (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="rounded-lg bg-blue-100/70 p-2 text-blue-600">
                            <Clock size={16} />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-800">
                              {r.timeSlot}
                            </p>
                            <span
                              className={`inline-block mt-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                inRange
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {inRange ? 'In Range' : 'Out of Range'}
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-base font-extrabold text-ink">
                            {r.glucoseValue}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              mg/dL
                            </span>
                          </p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-12 text-center text-slate-400">
                    <CalendarIcon className="mx-auto mb-2 opacity-30" size={36} />
                    <p className="text-sm font-semibold text-slate-600">
                      No logs on this date
                    </p>
                    <p className="text-xs mt-1">
                      Select a date with a colored indicator or log a new reading.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <Link
                href="/readings"
                className="flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700"
              >
                <Plus size={15} />
                Add Reading in Logbook
              </Link>

              <button
                type="button"
                onClick={() => onTabChange?.('dashboard')}
                className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 transition-colors"
              >
                Back to Dashboard
              </button>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* ================================== */}
      {/* SUMMARY STAT CARDS */}
      {/* ================================== */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ title, value, unit, Icon, bg, color }) => (
          <div key={title} className="panel flex items-center gap-4 p-5">
            <div className={`rounded-2xl p-4 ${bg} ${color}`}>
              <Icon size={27} />
            </div>

            <div>
              <p className="text-sm text-slate-500">{title}</p>
              <p className="mt-1 text-2xl font-extrabold text-ink">
                {value}{' '}
                <span className="text-xs font-semibold text-slate-500">
                  {unit}
                </span>
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* ================================== */}
      {/* CHARTS & QUICK STATS */}
      {/* ================================== */}

      {/* ================================== */}
      {/* ROW 1: GLUCOSE TREND & DAILY ALERTS */}
      {/* ================================== */}

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1.1fr]">
        {/* Glucose Trend Chart */}
        <section className="panel p-5 flex flex-col justify-between">
          <div>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
                <Activity className="text-blue-600" />
                Glucose Trend
              </h2>

              <Link
                href="/reports"
                className="text-sm font-semibold text-blue-600 hover:underline"
              >
                View reports →
              </Link>
            </div>

            {chart.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chart}>
                    <defs>
                      <linearGradient id="glucoseFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2580f6" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#2580f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>

                    <CartesianGrid strokeDasharray="4 4" stroke="#e5edf9" />
                    <XAxis dataKey="date" />
                    <YAxis domain={[40, 250]} />
                    <Tooltip />

                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#1769f5"
                      strokeWidth={3}
                      fill="url(#glucoseFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-72 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center">
                <Activity size={32} className="text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-slate-600">No glucose trend data yet</p>
                <p className="text-xs text-slate-400 mt-1">Logged blood sugar entries will generate your daily average graph here.</p>
                <Link href="/readings" className="mt-3 text-xs font-bold text-blue-600 hover:underline">
                  + Add First Reading
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Daily Health Alerts & Notifications Message Box (2 visible, remaining in scroll) */}
        <section className="panel p-5 flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="rounded-xl bg-amber-100 p-2 text-amber-700 shadow-xs">
                  <Bell size={18} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-ink">Daily Alerts</h2>
                  <p className="text-xs text-slate-500">2 active cards • Scroll for more</p>
                </div>
              </div>

              {notifications.filter((n) => !n.read).length > 0 ? (
                <button
                  type="button"
                  onClick={() => markAllAsRead()}
                  className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                >
                  <CheckCheck size={14} />
                  Mark all read
                </button>
              ) : (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                  All caught up
                </span>
              )}
            </div>

            {/* Alert Cards Container - exactly 2 cards open, remaining in scroll */}
            <div className="space-y-2.5 max-h-[195px] overflow-y-auto pr-1">
              {notifications.length > 0 ? (
                notifications.map((n) => {
                  const isAlert = n.type === 'alert';
                  const isWarning = n.type === 'warning';
                  const isReminder = n.type === 'reminder';

                  return (
                    <div
                      key={n.id}
                      onClick={() => markAsRead(n.id)}
                      className={`group relative flex items-start gap-2.5 rounded-xl p-3 cursor-pointer transition-all border ${
                        !n.read
                          ? isAlert
                            ? 'bg-rose-50/80 border-rose-200 shadow-xs'
                            : isWarning
                            ? 'bg-amber-50/80 border-amber-200'
                            : 'bg-blue-50/80 border-blue-200'
                          : 'bg-slate-50/70 border-slate-100 hover:bg-slate-100/60'
                      }`}
                    >
                      <div
                        className={`mt-0.5 rounded-lg p-2 shrink-0 ${
                          isAlert
                            ? 'bg-rose-100 text-rose-600'
                            : isWarning
                            ? 'bg-amber-100 text-amber-600'
                            : isReminder
                            ? 'bg-blue-100 text-blue-600'
                            : 'bg-emerald-100 text-emerald-600'
                        }`}
                      >
                        {isAlert ? (
                          <AlertCircle size={15} />
                        ) : isWarning ? (
                          <AlertTriangle size={15} />
                        ) : isReminder ? (
                          <Clock size={15} />
                        ) : (
                          <Sparkles size={15} />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p
                            className={`text-xs font-bold ${
                              !n.read ? 'text-ink' : 'text-slate-700'
                            }`}
                          >
                            {n.title}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0 ml-1">
                            {n.time}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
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
                <div className="py-12 text-center text-slate-400">
                  <Bell size={28} className="mx-auto mb-1.5 opacity-30 text-slate-400" />
                  <p className="text-xs font-semibold text-slate-600">No active alerts</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Your daily health tips and out-of-range warnings will appear here.</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-400">Synced with top bell</span>
            <Link
              href="/readings"
              className="font-bold text-blue-600 hover:text-blue-700 hover:underline"
            >
              + Add Reading
            </Link>
          </div>
        </section>
      </div>

      {/* ================================== */}
      {/* ROW 2: RECENT READINGS & QUICK STATS */}
      {/* ================================== */}

      {(() => {
        // Sorting: Most recent date first, then latest time slot first
        const slotOrder: Record<string, number> = {
          'After Dinner': 4,
          'After Lunch': 3,
          'After Breakfast': 2,
          'Morning (Fasting)': 1,
        };

        const sortedReadings = [...items].sort((a, b) => {
          const dateCmp = b.readingDate.localeCompare(a.readingDate);
          if (dateCmp !== 0) return dateCmp;
          return (slotOrder[b.timeSlot] || 0) - (slotOrder[a.timeSlot] || 0);
        });

        const pageSize = 5;
        const totalReadingPages = Math.max(1, Math.ceil(sortedReadings.length / pageSize));
        const paginatedReadings = sortedReadings.slice(
          (readingPage - 1) * pageSize,
          readingPage * pageSize
        );

        return (
          <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1.1fr]">
            {/* Recent Readings Table with Pagination */}
            <section className="panel p-5 flex flex-col justify-between">
              <div>
                <div className="mb-4 flex justify-between items-center">
                  <div>
                    <h2 className="text-lg font-bold text-ink">Recent Readings</h2>
                    <p className="text-xs text-slate-500">Sorted by most recent logs first</p>
                  </div>
                  <Link
                    href="/readings"
                    className="font-semibold text-sm text-blue-600 hover:underline"
                  >
                    View All →
                  </Link>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-sm">
                    <thead className="bg-blue-50 text-ink">
                      <tr>
                        {['Date', 'Time Slot', 'Glucose Value (mg/dL)'].map((t) => (
                          <th key={t} className="p-3 text-center">
                            {t}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {paginatedReadings.map((r) => {
                        const isOutOfRange = r.glucoseValue < 70 || r.glucoseValue > 180;
                        return (
                          <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors">
                            <td className="p-3 font-semibold text-slate-700 text-center">{r.readingDate}</td>
                            <td className="p-3 text-slate-600 text-center">{r.timeSlot}</td>
                            <td className="p-3 font-bold text-center">
                              <span
                                className={`inline-block px-2.5 py-0.5 rounded-md text-xs ${
                                  isOutOfRange
                                    ? 'bg-amber-100 text-amber-800 font-extrabold'
                                    : 'bg-blue-50 text-blue-700'
                                }`}
                              >
                                {r.glucoseValue} mg/dL
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {!items.length && (
                    <p className="p-8 text-center text-slate-500">
                      No readings yet. Add your first reading.
                    </p>
                  )}
                </div>
              </div>

              {/* Pagination Bar */}
              {sortedReadings.length > pageSize && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                  <span className="text-slate-500">
                    Showing{' '}
                    <span className="font-bold text-slate-800">
                      {(readingPage - 1) * pageSize + 1}–{Math.min(readingPage * pageSize, sortedReadings.length)}
                    </span>{' '}
                    of <span className="font-bold text-slate-800">{sortedReadings.length}</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={readingPage === 1}
                      onClick={() => setReadingPage((p) => Math.max(1, p - 1))}
                      className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      aria-label="Previous page"
                    >
                      <ChevronLeft size={15} />
                    </button>

                    {Array.from({ length: totalReadingPages }).map((_, i) => {
                      const pNum = i + 1;
                      return (
                        <button
                          key={pNum}
                          type="button"
                          onClick={() => setReadingPage(pNum)}
                          className={`h-7 w-7 rounded-lg text-xs font-bold transition-all ${
                            readingPage === pNum
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {pNum}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      disabled={readingPage === totalReadingPages}
                      onClick={() => setReadingPage((p) => Math.min(totalReadingPages, p + 1))}
                      className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      aria-label="Next page"
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Quick In-Range Stats with 3-Tier Clinical Breakdown */}
            <section className="panel p-5 flex flex-col justify-between">
              <div>
                <h2 className="mb-3 text-lg font-bold text-ink">Quick Stats</h2>

                {/* Main In-Range Donut Metric */}
                <div className="flex items-center justify-center my-2">
                  <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full border-[10px] border-emerald-400 bg-emerald-50 shadow-inner">
                    <span className="text-2xl font-extrabold text-emerald-700">
                      {inRangePercentage}%
                    </span>
                    <span className="text-[11px] font-semibold text-slate-600">In Range*</span>
                  </div>
                </div>

                {/* 3-Tier Clinical Breakdown Rows */}
                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
                  {/* In Range Row */}
                  <div className="flex items-center justify-between rounded-xl bg-emerald-50/70 p-2.5 border border-emerald-100/80">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-xs" />
                      <span className="text-xs font-bold text-slate-700">In Range (70–180 mg/dL)</span>
                    </div>
                    <span className="text-xs font-extrabold text-emerald-700">
                      {inRangeCount} {inRangeCount === 1 ? 'log' : 'logs'} ({inRangePercentage}%)
                    </span>
                  </div>

                  {/* Low Reading Row */}
                  <div className="flex items-center justify-between rounded-xl bg-rose-50/70 p-2.5 border border-rose-100/80">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-xs" />
                      <span className="text-xs font-bold text-slate-700">Low (&lt;70 mg/dL)</span>
                    </div>
                    <span className="text-xs font-extrabold text-rose-600">
                      {lowCount} {lowCount === 1 ? 'log' : 'logs'} ({lowPercentage}%)
                    </span>
                  </div>

                  {/* High Reading Row */}
                  <div className="flex items-center justify-between rounded-xl bg-amber-50/70 p-2.5 border border-amber-100/80">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-xs" />
                      <span className="text-xs font-bold text-slate-700">High (&gt;180 mg/dL)</span>
                    </div>
                    <span className="text-xs font-extrabold text-amber-600">
                      {highCount} {highCount === 1 ? 'log' : 'logs'} ({highPercentage}%)
                    </span>
                  </div>
                </div>
              </div>

              <p className="mt-3 rounded-xl bg-slate-50 p-2.5 text-center text-[11px] text-slate-500 border border-slate-100">
                *Illustrative range indicator (70–180 mg/dL). Follow your clinician’s advice.
              </p>
            </section>
          </div>
        );
      })()}
    </>
  );
}
