import { notificationsApi } from './api';

export interface AppNotification {
  id: string;
  type: 'alert' | 'warning' | 'reminder' | 'info';
  title: string;
  message: string;
  time: string;
  read: boolean;
}

const NOTIF_KEY = 'sweety_notifications_v1';

export function getNotifications(): AppNotification[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(NOTIF_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function saveNotifications(items: AppNotification[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(NOTIF_KEY, JSON.stringify(items));
}

export function syncBackendNotifications(): void {
  if (typeof window === 'undefined') return;
  notificationsApi.getAll().then((res) => {
    if (res.success && res.data) {
      const mapped: AppNotification[] = res.data.map((n) => ({
        id: n.id,
        type: (n.type === 'success' ? 'info' : n.type) as any,
        title: n.title,
        message: n.message,
        time: new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: n.is_read,
      }));
      saveNotifications(mapped);
      window.dispatchEvent(new Event('sweety_notifications_changed'));
    }
  });
}

export function addNotification(notification: Omit<AppNotification, 'id' | 'read' | 'time'>): void {
  if (typeof window === 'undefined') return;
  const current = getNotifications();
  const newItem: AppNotification = {
    ...notification,
    id: `notif_${Date.now()}`,
    read: false,
    time: 'Just now',
  };
  const updated = [newItem, ...current];
  saveNotifications(updated);
  window.dispatchEvent(new Event('sweety_notifications_changed'));
}

export function markAsRead(id: string): AppNotification[] {
  const items = getNotifications().map((n) =>
    n.id === id ? { ...n, read: true } : n
  );
  saveNotifications(items);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('sweety_notifications_changed'));
  }
  notificationsApi.markAsRead(id).catch(() => {});
  return items;
}

export function markAllAsRead(): AppNotification[] {
  const items = getNotifications().map((n) => ({ ...n, read: true }));
  saveNotifications(items);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('sweety_notifications_changed'));
  }
  notificationsApi.markAllAsRead().catch(() => {});
  return items;
}
