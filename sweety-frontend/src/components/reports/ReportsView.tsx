'use client';

import { useEffect, useMemo, useState } from 'react';

import {
  Activity,
  Trophy,
  ArrowDown,
  ChartNoAxesColumnIncreasing,
  Download,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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
import { getReadings, saveReadings, getUser } from '@/lib/storage';
import { readingsApi } from '@/lib/api';

// ============================================
// TYPES & TABS
// ============================================

type ReportTab = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly' | 'Custom';

const reportTabs: { id: ReportTab; label: string }[] = [
  { id: 'Daily', label: 'Daily Report' },
  { id: 'Weekly', label: 'Weekly Report' },
  { id: 'Monthly', label: 'Monthly Report' },
  { id: 'Yearly', label: 'Yearly Report' },
  { id: 'Custom', label: 'From Date - To Date' },
];

// ============================================
// REPORTS VIEW COMPONENT
// ============================================

export default function ReportsView() {
  // Readings Data State
  const [items, setItems] = useState<Reading[]>([]);
  const [userName, setUserName] = useState('');
  const [downloaded, setDownloaded] = useState(false);

  // Report Period & Date Filter State
  const [tab, setTab] = useState<ReportTab>('Daily');
  const [reportPage, setReportPage] = useState(1);

  // Dynamic Date Helpers
  const getToday = () => new Date().toISOString().slice(0, 10);
  const getSevenDaysAgo = () => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return d.toISOString().slice(0, 10);
  };
  const getMonthStr = () => new Date().toISOString().slice(0, 7);
  const getYearStr = () => String(new Date().getFullYear());
  const getMonthStart = () => `${new Date().toISOString().slice(0, 7)}-01`;

  // Input states for various tabs
  const [singleDate, setSingleDate] = useState(getToday);
  const [weekStart, setWeekStart] = useState(getSevenDaysAgo);
  const [weekEnd, setWeekEnd] = useState(getToday);
  const [monthDate, setMonthDate] = useState(getMonthStr);
  const [yearDate, setYearDate] = useState(getYearStr);
  const [fromDate, setFromDate] = useState(getMonthStart);
  const [toDate, setToDate] = useState(getToday);

  function handleWeekStartChange(newStart: string) {
    setWeekStart(newStart);
    if (newStart) {
      const d = new Date(newStart + 'T00:00:00');
      d.setDate(d.getDate() + 6);
      setWeekEnd(d.toISOString().slice(0, 10));
    }
  }

  function handleWeekEndChange(newEnd: string) {
    setWeekEnd(newEnd);
    if (newEnd) {
      const d = new Date(newEnd + 'T00:00:00');
      d.setDate(d.getDate() - 6);
      setWeekStart(d.toISOString().slice(0, 10));
    }
  }

  useEffect(() => {
    setItems(getReadings());
    const u = getUser();
    setUserName(u?.name ? u.name.charAt(0).toUpperCase() + u.name.slice(1) : 'User');

    readingsApi.getPaginated({ page: 1, limit: 200 }).then((res) => {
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
  }, []);

  // ============================================
  // PERIOD CALCULATION
  // ============================================

  const period = useMemo(() => {
    if (tab === 'Daily') {
      return {
        start: singleDate,
        end: singleDate,
        label: `Daily Report (${singleDate})`,
      };
    }

    if (tab === 'Weekly') {
      return {
        start: weekStart,
        end: weekEnd,
        label: `Weekly Report (${weekStart} to ${weekEnd})`,
      };
    }

    if (tab === 'Monthly') {
      const [y, m] = monthDate.split('-');
      const first = `${monthDate}-01`;
      const lastDay = new Date(Number(y), Number(m), 0).getDate();
      const last = `${monthDate}-${String(lastDay).padStart(2, '0')}`;
      return {
        start: first,
        end: last,
        label: `Monthly Report (${monthDate})`,
      };
    }

    if (tab === 'Yearly') {
      return {
        start: `${yearDate}-01-01`,
        end: `${yearDate}-12-31`,
        label: `Yearly Report (${yearDate})`,
      };
    }

    // Custom: From Date - To Date
    const start = fromDate || '2026-01-01';
    const end = toDate || '2026-12-31';
    return {
      start,
      end,
      label: `Custom Report (${start} to ${end})`,
    };
  }, [tab, singleDate, monthDate, yearDate, fromDate, toDate]);

  // Filtered rows for the selected period
  const rows = useMemo(() => {
    return items
      .filter(
        (r) => r.readingDate >= period.start && r.readingDate <= period.end
      )
      .sort((a, b) => b.readingDate.localeCompare(a.readingDate));
  }, [items, period]);

  // Reset page when period changes
  useEffect(() => {
    setReportPage(1);
  }, [tab, period]);

  const pageSize = 5;
  const totalReportPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const paginatedRows = rows.slice(
    (reportPage - 1) * pageSize,
    reportPage * pageSize
  );

  // Statistics
  const values = rows.map((r) => r.glucoseValue);
  const high = values.length ? Math.max(...values) : 0;
  const low = values.length ? Math.min(...values) : 0;
  const avg = values.length
    ? values.reduce((a, b) => a + b, 0) / values.length
    : 0;

  const stats = [
    {
      label: 'Highest Reading',
      value: high,
      Icon: Trophy,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      label: 'Lowest Reading',
      value: low,
      Icon: ArrowDown,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      label: 'Average Reading',
      value: avg.toFixed(1),
      Icon: ChartNoAxesColumnIncreasing,
      color: 'text-violet-600',
      bg: 'bg-violet-50',
    },
    {
      label: 'Total Readings',
      value: rows.length,
      Icon: Activity,
      color: 'text-teal-600',
      bg: 'bg-teal-50',
    },
  ];

  // Chart data formatting
  const chartData = useMemo(() => {
    if (tab === 'Daily') {
      return [...rows].reverse().map((r) => ({
        label: r.timeSlot.replace(' (Fasting)', ''),
        value: r.glucoseValue,
      }));
    }

    // For multi-day reports, show formatted dates
    return [...rows].reverse().map((r) => ({
      label: new Date(r.readingDate + 'T00:00:00').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      value: r.glucoseValue,
    }));
  }, [rows, tab]);

  // PDF Export Handler - Direct A4 File Download
  function handleExportPDF() {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    // Top Brand Accent Bar
    doc.setFillColor(37, 99, 235);
    doc.rect(14, 12, 182, 3, 'F');

    // Brand Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.setTextColor(23, 105, 245);
    doc.text('Sweety Blood Glucose Tracker', 14, 25);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('Personal Glucose Health Report', 14, 31);

    // Patient & Date details on Right
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.text(`Patient: ${userName}`, 196, 25, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Generated: ${new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })}`,
      196,
      31,
      { align: 'right' }
    );

    // Report Period Banner
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(14, 37, 182, 10, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(`Report Period: ${period.label}`, 18, 43.5);

    // 4 Summary Stat Cards on A4 sheet
    const cardWidth = 43;
    const cardGap = 3.3;
    const cardY = 51;
    const cardH = 19;

    const statItems = [
      { label: 'Highest Reading', val: `${high} mg/dL`, color: [37, 99, 235] },
      { label: 'Lowest Reading', val: `${low} mg/dL`, color: [16, 185, 129] },
      { label: 'Average Glucose', val: `${avg.toFixed(1)} mg/dL`, color: [124, 58, 237] },
      { label: 'Total Readings', val: `${rows.length} logs`, color: [13, 148, 136] },
    ];

    statItems.forEach((st, idx) => {
      const cx = 14 + idx * (cardWidth + cardGap);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(cx, cardY, cardWidth, cardH, 2, 2, 'FD');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(st.label, cx + 4, cardY + 6.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(st.color[0], st.color[1], st.color[2]);
      doc.text(st.val, cx + 4, cardY + 14.5);
    });

    // Complete Readings Table - ALL ROWS INCLUDED (not just paginated slice!)
    const tableBody = rows.map((r) => {
      const status =
        r.glucoseValue < 70
          ? 'Low (<70 mg/dL)'
          : r.glucoseValue > 180
          ? 'High (>180 mg/dL)'
          : 'In Range (70–180 mg/dL)';
      return [r.readingDate, r.timeSlot, `${r.glucoseValue} mg/dL`, status];
    });

    autoTable(doc, {
      startY: 75,
      head: [['Date', 'Time Slot', 'Glucose Level', 'Clinical Status']],
      body: tableBody.length
        ? tableBody
        : [['-', 'No readings logged in this period', '-', '-']],
      theme: 'grid',
      headStyles: {
        fillColor: [37, 99, 235],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 9,
        halign: 'center',
      },
      bodyStyles: {
        fontSize: 8.5,
        textColor: [30, 41, 59],
        halign: 'center',
        cellPadding: 3,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 35 },
        1: { halign: 'center', cellWidth: 50 },
        2: { halign: 'center', fontStyle: 'bold', cellWidth: 45 },
        3: { halign: 'center', cellWidth: 52 },
      },
      margin: { left: 14, right: 14, bottom: 20 },
    });

    // Page Numbers & Footer on each page
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        '*Illustrative glucose health report generated by Sweety. Follow your doctor’s clinical advice.',
        14,
        290
      );
      doc.text(`Page ${i} of ${pageCount}`, 196, 290, { align: 'right' });
    }

    // Trigger direct file download
    const safePeriodLabel = period.label.replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(`Sweety_Report_${safePeriodLabel}.pdf`);

    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 3000);
  }

  // ============================================
  // UI
  // ============================================

  return (
    <>
      {/* Floating Success Pop-Up on Download */}
      {downloaded && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 rounded-2xl bg-emerald-600 px-5 py-3.5 text-white shadow-2xl animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-sm font-bold">PDF Downloaded!</p>
            <p className="text-xs text-emerald-100">
              A4 report with all {rows.length} readings downloaded to your device.
            </p>
          </div>
        </div>
      )}
      {/* ================================== */}
      {/* REPORT TYPE SWITCHER & EXPORT PDF */}
      {/* ================================== */}

      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        {/* Report Tab Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {reportTabs.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all ${
                tab === id
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-200'
                  : 'panel text-slate-600 hover:bg-blue-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Export PDF Button */}
        <button
          onClick={handleExportPDF}
          className="btn-primary flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold shadow-md transition-transform hover:scale-[1.02]"
          title="Export report as PDF"
        >
          <Download size={17} />
          Export PDF
        </button>
      </div>

      {/* ================================== */}
      {/* REPORT METRICS & DETAILS */}
      {/* ================================== */}

      <section className="panel p-5 sm:p-6">
        {/* Date Filter Toolbar (Based on Active Tab) */}
        <div className="no-print mb-6">
          {tab === 'Daily' && (
            <label className="flex max-w-xs items-center gap-3 text-sm font-semibold text-slate-700">
              Select Date
              <input
                type="date"
                className="field"
                value={singleDate}
                onChange={(e) => setSingleDate(e.target.value)}
              />
            </label>
          )}

          {tab === 'Weekly' && (
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                Starting Date
                <input
                  type="date"
                  className="field w-auto"
                  value={weekStart}
                  onChange={(e) => handleWeekStartChange(e.target.value)}
                />
              </label>

              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                Ending Date
                <input
                  type="date"
                  className="field w-auto"
                  value={weekEnd}
                  onChange={(e) => handleWeekEndChange(e.target.value)}
                />
              </label>
            </div>
          )}

          {tab === 'Monthly' && (
            <label className="flex max-w-xs items-center gap-3 text-sm font-semibold text-slate-700">
              Select Month
              <input
                type="month"
                className="field"
                value={monthDate}
                onChange={(e) => setMonthDate(e.target.value)}
              />
            </label>
          )}

          {tab === 'Yearly' && (
            <label className="flex max-w-xs items-center gap-3 text-sm font-semibold text-slate-700">
              Select Year
              <select
                className="field"
                value={yearDate}
                onChange={(e) => setYearDate(e.target.value)}
              >
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
              </select>
            </label>
          )}

          {tab === 'Custom' && (
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                From Date
                <input
                  type="date"
                  className="field w-auto"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                />
              </label>

              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                To Date
                <input
                  type="date"
                  className="field w-auto"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                />
              </label>
            </div>
          )}
        </div>

        {/* 4 Summary Stat Cards */}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, Icon, color, bg }) => (
            <div
              key={label}
              className="flex items-center gap-3 rounded-2xl border border-slate-100 p-4"
            >
              <div className={`rounded-xl p-3 ${bg} ${color}`}>
                <Icon size={24} />
              </div>

              <div>
                <p className="text-xs text-slate-500">{label}</p>
                <p className="text-xl font-extrabold text-ink">
                  {value}{' '}
                  <span className="text-xs font-medium text-slate-500">
                    {label === 'Total Readings' ? '' : 'mg/dL'}
                  </span>
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Split Grid: Period Table + Trend Chart */}
        <div className="mt-6 grid gap-5 xl:grid-cols-[0.9fr_1.5fr]">
          {/* Readings Table */}
          <div>
            <h2 className="mb-3 font-bold text-ink">
              {tab === 'Daily'
                ? 'Glucose Readings for Selected Day'
                : 'Readings in This Period'}
            </h2>

            <div className="overflow-hidden rounded-xl border border-slate-100">
              <table className="w-full text-sm">
                <thead className="bg-blue-50 text-ink">
                  <tr>
                    {tab !== 'Daily' && (
                      <th className="p-3 text-center">Date</th>
                    )}
                    <th className="p-3 text-center">Time Slot</th>
                    <th className="p-3 text-center">mg/dL</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedRows.map((r) => {
                    const isOutOfRange =
                      r.glucoseValue < 70 || r.glucoseValue > 180;
                    return (
                      <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50/50 transition-colors">
                        {tab !== 'Daily' && (
                          <td className="p-3 text-center text-xs font-semibold text-slate-700">
                            {r.readingDate}
                          </td>
                        )}
                        <td className="p-3 text-center text-slate-700">
                          {r.timeSlot}
                        </td>
                        <td className="p-3 text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-md font-bold text-xs ${
                              isOutOfRange
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {r.glucoseValue}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {!rows.length && (
                <p className="p-8 text-center text-sm text-slate-500">
                  No readings for this report period.
                </p>
              )}
            </div>

            {/* Pagination Controls for Period Readings Table */}
            {rows.length > pageSize && (
              <div className="no-print mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <span className="text-slate-500">
                  Showing{' '}
                  <span className="font-bold text-slate-800">
                    {(reportPage - 1) * pageSize + 1}–{Math.min(reportPage * pageSize, rows.length)}
                  </span>{' '}
                  of <span className="font-bold text-slate-800">{rows.length}</span>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={reportPage === 1}
                    onClick={() => setReportPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Previous page"
                  >
                    <ChevronLeft size={14} />
                  </button>

                  {Array.from({ length: totalReportPages }).map((_, i) => {
                    const pNum = i + 1;
                    return (
                      <button
                        key={pNum}
                        type="button"
                        onClick={() => setReportPage(pNum)}
                        className={`h-7 w-7 rounded-lg text-xs font-bold transition-all ${
                          reportPage === pNum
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
                    disabled={reportPage === totalReportPages}
                    onClick={() => setReportPage((p) => Math.min(totalReportPages, p + 1))}
                    className="rounded-lg border border-slate-200 p-1.5 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Next page"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Trend Chart */}
          <div>
            <h2 className="mb-3 font-bold text-ink">Glucose Trend</h2>

            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="glucoseReportFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2580f6" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#2580f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="4 4" stroke="#e5edf9" />
                  <XAxis dataKey="label" />
                  <YAxis domain={[40, 250]} />
                  <Tooltip />

                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#1769f5"
                    strokeWidth={3}
                    fill="url(#glucoseReportFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
