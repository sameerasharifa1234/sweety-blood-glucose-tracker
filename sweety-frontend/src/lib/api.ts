import type { Reading, Slot, UserProfile } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'sweety_jwt_token';

// ============================================
// TOKEN & AUTH HELPERS
// ============================================

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeAuthToken(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; error?: string }> {
  const token = getAuthToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const json = await res.json();

    if (!res.ok) {
      return {
        success: false,
        error: json.error || `Request failed with status ${res.status}`,
      };
    }

    return {
      success: true,
      data: json.data,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Network request failed. Ensure backend server is running.',
    };
  }
}

// ============================================
// AUTH API
// ============================================

export const authApi = {
  async register(name: string, email: string, password: string) {
    const res = await request<{ user: any; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    if (res.success && res.data?.token) {
      setAuthToken(res.data.token);
    }
    return res;
  },

  async login(email: string, password: string) {
    const res = await request<{ user: any; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.success && res.data?.token) {
      setAuthToken(res.data.token);
    }
    return res;
  },

  async forgotPassword(email: string) {
    return request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(email: string, otp: string, newPassword: string) {
    return request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, otp, newPassword }),
    });
  },

  logout() {
    removeAuthToken();
    if (typeof window !== 'undefined') {
      localStorage.removeItem('sweety_auth_v1');
    }
  },
};

// ============================================
// USER PROFILE API
// ============================================

export const userApi = {
  async getProfile() {
    const res = await request<{
      id: string;
      name: string;
      email: string;
      avatar_url: string | null;
    }>('/user/profile');

    if (res.success && res.data) {
      return {
        success: true,
        data: {
          name: res.data.name,
          email: res.data.email,
          avatar: res.data.avatar_url || undefined,
        },
      };
    }
    return res as { success: boolean; data?: UserProfile; error?: string };
  },

  async updateProfile(name?: string, email?: string) {
    const res = await request<{
      id: string;
      name: string;
      email: string;
      avatar_url: string | null;
    }>('/user/profile', {
      method: 'PUT',
      body: JSON.stringify({ name, email }),
    });

    if (res.success && res.data) {
      return {
        success: true,
        data: {
          name: res.data.name,
          email: res.data.email,
          avatar: res.data.avatar_url || undefined,
        },
      };
    }
    return res as { success: boolean; data?: UserProfile; error?: string };
  },

  async uploadAvatar(imageBase64: string, contentType: string = 'image/png') {
    return request<{ avatar_url: string }>('/user/avatar', {
      method: 'POST',
      body: JSON.stringify({ image: imageBase64, contentType }),
    });
  },
};

// ============================================
// READINGS API
// ============================================

export interface BackendReading {
  id: string;
  user_id: string;
  glucose_value: number;
  unit: string;
  time_slot: string;
  reading_date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const readingsApi = {
  async getPaginated(params?: {
    page?: number;
    limit?: number;
    timeSlot?: string;
    date?: string;
    search?: string;
  }) {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.append('page', params.page.toString());
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.timeSlot) searchParams.append('timeSlot', params.timeSlot);
    if (params?.date) searchParams.append('date', params.date);
    if (params?.search) searchParams.append('search', params.search);

    const qs = searchParams.toString();
    return request<{
      readings: BackendReading[];
      total: number;
      page: number;
      totalPages: number;
    }>(`/readings${qs ? `?${qs}` : ''}`);
  },

  async getCalendar(year: number, month: number) {
    return request<BackendReading[]>(`/readings/calendar?year=${year}&month=${month}`);
  },

  async getById(id: string) {
    return request<BackendReading>(`/readings/${id}`);
  },

  async create(data: {
    glucose_value: number;
    unit?: string;
    time_slot: string;
    reading_date: string;
    notes?: string;
  }) {
    return request<BackendReading>('/readings', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async update(id: string, data: Partial<{
    glucose_value: number;
    unit?: string;
    time_slot: string;
    reading_date: string;
    notes?: string;
  }>) {
    return request<BackendReading>(`/readings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  async delete(id: string) {
    return request<{ message: string }>(`/readings/${id}`, {
      method: 'DELETE',
    });
  },
};

// ============================================
// DASHBOARD & STATS API
// ============================================

export const dashboardApi = {
  async getStats() {
    return request<{
      timeInRangePercentage: number;
      inRangeCount: number;
      outOfRangeCount: number;
      totalReadings: number;
      averageReading: number;
      highestReading: number;
      lowestReading: number;
      recentReadings: BackendReading[];
      trend: { date: string; value: number; timeSlot: string }[];
    }>('/dashboard/stats');
  },

  async getRecent(limit: number = 5) {
    return request<BackendReading[]>(`/dashboard/recent?limit=${limit}`);
  },
};

// ============================================
// REPORTS API
// ============================================

export interface ReportData {
  highest: number;
  lowest: number;
  average: number;
  total: number;
  readings: BackendReading[];
  trend: { date: string; value: number; timeSlot: string }[];
}

export const reportsApi = {
  async getDaily(date: string) {
    return request<ReportData>(`/reports/daily?date=${date}`);
  },

  async getWeekly(startDate: string, endDate: string) {
    return request<ReportData>(`/reports/weekly?startDate=${startDate}&endDate=${endDate}`);
  },

  async getMonthly(year: number, month: number) {
    return request<ReportData>(`/reports/monthly?year=${year}&month=${month}`);
  },

  async getYearly(year: number) {
    return request<ReportData>(`/reports/yearly?year=${year}`);
  },

  async getCustom(fromDate: string, toDate: string) {
    return request<ReportData>(`/reports/custom?fromDate=${fromDate}&toDate=${toDate}`);
  },
};

// ============================================
// NOTIFICATIONS API
// ============================================

export interface NotificationItem {
  id: string;
  user_id: string;
  type: 'warning' | 'alert' | 'info' | 'success';
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export const notificationsApi = {
  async getAll(limit: number = 20) {
    return request<NotificationItem[]>(`/notifications?limit=${limit}`);
  },

  async markAsRead(id: string) {
    return request<{ message: string }>(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  },

  async markAllAsRead() {
    return request<{ message: string }>('/notifications/read-all', {
      method: 'PATCH',
    });
  },
};
