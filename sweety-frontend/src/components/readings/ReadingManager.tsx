'use client';

import { useEffect, useMemo, useState } from 'react';

import {
  Plus,
  Search,
  Trash2,
  Pencil,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';

import type { Reading, Slot } from '@/types';
import { getReadings, saveReadings } from '@/lib/storage';
import { validateReading } from '@/lib/validation';
import { readingsApi, BackendReading } from '@/lib/api';

function mapBackendToReading(br: BackendReading): Reading {
  return {
    id: br.id,
    readingDate: br.reading_date,
    timeSlot: br.time_slot as Slot,
    glucoseValue: Number(br.glucose_value),
  };
}

// ============================================
// CONSTANTS & CONFIGURATION
// ============================================

const slots: Slot[] = [
  'Morning (Fasting)',
  'After Breakfast',
  'After Lunch',
  'After Dinner',
];

// ============================================
// READING MANAGER COMPONENT
// ============================================

export default function ReadingManager() {
  // Readings Data State
  const [items, setItems] = useState<Reading[]>([]);

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All Time Slots');
  const [page, setPage] = useState(1);

  // Form Modal State
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<string | undefined>();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [slot, setSlot] = useState<Slot>(slots[0]);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  // View Details Modal State
  const [view, setView] = useState<Reading | null>(null);

  // Delete Confirmation Modal State
  const [deleteTarget, setDeleteTarget] = useState<Reading | null>(null);

  // Toast Notification State
  const [toast, setToast] = useState<{ show: boolean; message: string }>({
    show: false,
    message: '',
  });

  useEffect(() => {
    // 1. Load cached items immediately
    setItems(getReadings());

    // 2. Fetch fresh readings from Backend API
    readingsApi.getPaginated({ page: 1, limit: 100 }).then((res) => {
      if (res.success && res.data?.readings) {
        const mapped = res.data.readings.map(mapBackendToReading);
        setItems(mapped);
        saveReadings(mapped);
      }
    });
  }, []);

  // Reset page when filter or search changes
  useEffect(() => {
    setPage(1);
  }, [search, filter]);

  // ============================================
  // FILTERING & SORTING
  // ============================================

  const filtered = useMemo(() => {
    const slotOrder: Record<string, number> = {
      'After Dinner': 4,
      'After Lunch': 3,
      'After Breakfast': 2,
      'Morning (Fasting)': 1,
    };

    return items
      .filter((r) => {
        const matchesSearch =
          !search ||
          r.readingDate.includes(search) ||
          new Date(r.readingDate + 'T00:00:00')
            .toLocaleDateString()
            .toLowerCase()
            .includes(search.toLowerCase());

        const matchesSlot = filter === 'All Time Slots' || r.timeSlot === filter;

        return matchesSearch && matchesSlot;
      })
      .sort((a, b) => {
        const dateCmp = b.readingDate.localeCompare(a.readingDate);
        if (dateCmp !== 0) return dateCmp;
        return (slotOrder[b.timeSlot] || 0) - (slotOrder[a.timeSlot] || 0);
      });
  }, [items, search, filter]);

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginatedItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  // ============================================
  // ACTION HANDLERS
  // ============================================

  function openForm(r?: Reading) {
    setEditing(r?.id);
    setDate(r?.readingDate || new Date().toISOString().slice(0, 10));
    setSlot(r?.timeSlot || slots[0]);
    setValue(r ? String(r.glucoseValue) : '');
    setError('');
    setModal(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();

    const err = validateReading(date, slot, value, items, editing);
    if (err) {
      setError(err);
      return;
    }

    const tempId = editing || crypto.randomUUID();
    const next = editing
      ? items.map((r) =>
          r.id === editing
            ? {
                ...r,
                readingDate: date,
                timeSlot: slot,
                glucoseValue: Number(value),
              }
            : r
        )
      : [
          {
            id: tempId,
            readingDate: date,
            timeSlot: slot,
            glucoseValue: Number(value),
          },
          ...items,
        ];

    setItems(next);
    saveReadings(next);
    setModal(false);

    // Sync with backend API
    if (editing) {
      const res = await readingsApi.update(editing, {
        glucose_value: Number(value),
        time_slot: slot,
        reading_date: date,
      });
      if (res.success && res.data) {
        const updatedMapped = items.map((r) => (r.id === editing ? mapBackendToReading(res.data!) : r));
        setItems(updatedMapped);
        saveReadings(updatedMapped);
      }
      setToast({ show: true, message: 'Reading updated successfully!' });
      setTimeout(() => setToast({ show: false, message: '' }), 2500);
    } else {
      const res = await readingsApi.create({
        glucose_value: Number(value),
        time_slot: slot,
        reading_date: date,
      });
      if (res.success && res.data) {
        const finalItems = items.map((r) => (r.id === tempId ? mapBackendToReading(res.data!) : r));
        if (!finalItems.some((r) => r.id === res.data!.id)) {
          finalItems.unshift(mapBackendToReading(res.data));
        }
        setItems(finalItems);
        saveReadings(finalItems);
      }
      setToast({ show: true, message: 'Reading added successfully!' });
      setTimeout(() => setToast({ show: false, message: '' }), 2500);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);

    const next = items.filter((r) => r.id !== id);
    setItems(next);
    saveReadings(next);

    setToast({ show: true, message: 'Reading successfully deleted!' });
    setTimeout(() => {
      setToast({ show: false, message: '' });
    }, 2500);

    // Delete in backend API
    await readingsApi.delete(id);
  }

  // ============================================
  // UI
  // ============================================

  return (
    <>
      {/* ================================== */}
      {/* MAIN READINGS PANEL */}
      {/* ================================== */}

      <section className="panel p-5 sm:p-6">
        {/* Search, Filter & Add Action Toolbar */}
        <div className="mb-5 flex flex-col gap-3 md:flex-row">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              size={18}
            />
            <input
              className="field !pl-12"
              placeholder="Search by date..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Time Slot Filter Dropdown */}
          <select
            className="field md:max-w-64"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option>All Time Slots</option>
            {slots.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>

          {/* Add Reading Button */}
          <button
            type="button"
            suppressHydrationWarning
            className="btn-primary flex items-center justify-center gap-2"
            onClick={() => openForm()}
          >
            <Plus size={20} />
            Add Reading
          </button>
        </div>

        {/* Readings Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-blue-50 text-ink">
              <tr>
                {['Date', 'Time Slot', 'Glucose Value (mg/dL)', 'Actions'].map(
                  (x) => (
                    <th key={x} className="p-4 text-center font-bold">
                      {x}
                    </th>
                  )
                )}
              </tr>
            </thead>

            <tbody>
              {paginatedItems.map((r) => {
                const isOutOfRange = r.glucoseValue < 70 || r.glucoseValue > 180;
                return (
                  <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors">
                    <td className="p-4 font-semibold text-ink text-center">
                      {new Date(r.readingDate + 'T00:00:00').toLocaleDateString(
                        'en-US',
                        {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        }
                      )}
                    </td>

                    <td className="p-4 text-slate-600 text-center">{r.timeSlot}</td>

                    <td className="p-4 text-center">
                      <span
                        className={`inline-block rounded-full px-5 py-1.5 font-bold text-sm ${
                          isOutOfRange
                            ? 'bg-amber-100 text-amber-800 font-extrabold'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {r.glucoseValue}
                      </span>
                    </td>

                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setView(r)}
                          className="rounded-lg bg-blue-50 p-2 text-blue-600 hover:bg-blue-100 transition-colors"
                          title="View"
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          onClick={() => openForm(r)}
                          className="rounded-lg bg-amber-50 p-2 text-amber-600 hover:bg-amber-100 transition-colors"
                          title="Edit"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          type="button"
                          suppressHydrationWarning
                          onClick={() => setDeleteTarget(r)}
                          className="rounded-lg bg-red-50 p-2 text-red-600 hover:bg-red-100 transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="p-12 text-center text-slate-500">
              No readings found. Add your first reading to get started.
            </div>
          )}
        </div>

        {/* Pagination Bar & Table Summary */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <span className="text-slate-500">
            Showing{' '}
            <span className="font-bold text-slate-800">
              {filtered.length === 0
                ? 0
                : (page - 1) * pageSize + 1}
              –{Math.min(page * pageSize, filtered.length)}
            </span>{' '}
            of <span className="font-bold text-slate-800">{filtered.length}</span> readings
          </span>

          {filtered.length > pageSize && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>

              {Array.from({ length: totalPages }).map((_, i) => {
                const pNum = i + 1;
                return (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`h-8 w-8 rounded-lg text-xs font-bold transition-all ${
                      page === pNum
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
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ================================== */}
      {/* ADD / EDIT READING MODAL */}
      {/* ================================== */}

      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form
            onSubmit={save}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
          >
            {/* Modal Header */}
            <div className="mb-5 flex justify-between items-center">
              <h2 className="text-xl font-bold text-ink">
                {editing ? 'Edit Reading' : 'Add New Reading'}
              </h2>
              <button
                type="button"
                onClick={() => setModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            {/* Date Input */}
            <label className="mb-4 block text-sm font-semibold text-slate-700">
              Reading Date
              <input
                type="date"
                className="field mt-2"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>

            {/* Time Slot Select */}
            <label className="mb-4 block text-sm font-semibold text-slate-700">
              Time Slot
              <select
                className="field mt-2"
                value={slot}
                onChange={(e) => setSlot(e.target.value as Slot)}
              >
                {slots.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>

            {/* Glucose Value Input */}
            <label className="mb-4 block text-sm font-semibold text-slate-700">
              Glucose Value (mg/dL)
              <input
                type="number"
                className="field mt-2"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="e.g. 110"
              />
            </label>

            {/* Validation Error Banner */}
            {error && (
              <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                className="rounded-xl border border-slate-200 px-5 py-3 font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                onClick={() => setModal(false)}
              >
                Cancel
              </button>

              <button className="btn-primary">Save Reading</button>
            </div>
          </form>
        </div>
      )}

      {/* ================================== */}
      {/* VIEW DETAILS MODAL */}
      {/* ================================== */}

      {view && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-ink">Reading Details</h3>
              <button
                onClick={() => setView(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>

            <p className="mt-5 text-sm font-semibold text-slate-500">
              {view.timeSlot}
            </p>

            <p className="my-2 text-4xl font-extrabold text-blue-600">
              {view.glucoseValue}{' '}
              <span className="text-base font-normal text-slate-500">
                mg/dL
              </span>
            </p>

            <p className="text-sm text-slate-500">{view.readingDate}</p>
          </div>
        </div>
      )}

      {/* ================================== */}
      {/* CUSTOM DELETE CONFIRMATION POPUP */}
      {/* ================================== */}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3.5 mb-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600 shrink-0">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-ink">Delete Glucose Reading</h3>
                <p className="text-xs text-slate-500">This action cannot be undone.</p>
              </div>
            </div>

            <div className="my-4 rounded-xl bg-slate-50 border border-slate-100 p-4">
              <div className="flex justify-between items-center text-sm">
                <span className="font-semibold text-slate-700">{deleteTarget.timeSlot}</span>
                <span className="font-bold text-blue-600">{deleteTarget.glucoseValue} mg/dL</span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{deleteTarget.readingDate}</p>
            </div>

            <p className="text-sm text-slate-600 mb-6">
              Are you sure you want to permanently delete this reading from your logs?
            </p>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-red-200 hover:bg-red-700 transition-colors flex items-center gap-2"
              >
                <Trash2 size={16} />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Success Pop-Up Notification */}
      {toast.show && (
        <div className="fixed top-6 right-6 z-50 flex items-center gap-3 rounded-2xl bg-emerald-600 px-5 py-3.5 text-white shadow-2xl animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <p className="text-sm font-bold">{toast.message}</p>
          </div>
        </div>
      )}
    </>
  );
}
