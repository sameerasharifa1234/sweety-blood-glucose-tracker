import type { Reading, UserProfile } from '@/types';

const READING_KEY = 'sweety_readings_v1';
const USER_KEY = 'sweety_user_v1';
const AUTH_KEY = 'sweety_auth_v1';

export function getReadings(): Reading[] {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(READING_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Reading[];
  } catch {
    return [];
  }
}

export function saveReadings(items: Reading[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(READING_KEY, JSON.stringify(items));
}

export function getUser(): UserProfile {
  if (typeof window === 'undefined') return { name: '', email: '' };
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : { name: '', email: '' };
  } catch {
    return { name: '', email: '' };
  }
}

export function saveUser(user: UserProfile): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event('sweety_user_changed'));
}

export function setAuth(email: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(AUTH_KEY, email);
}

export function isAuthed(): boolean {
  return typeof window !== 'undefined' && !!localStorage.getItem(AUTH_KEY);
}

export function clearAuth(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(AUTH_KEY);
}
