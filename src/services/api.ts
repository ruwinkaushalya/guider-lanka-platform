import { getAuthToken } from './authToken';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';
const SMS_API_KEY = 'guider-lanka-dev-key';

async function fetchAPI<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  // Include auth token if available
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    headers,
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: `HTTP ${response.status}` }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }
  return response.json();
}

// ─── Auth ───────────────────────────────────────────────────────

export const apiAuth = {
  devLogin: (email: string, password: string) =>
    fetchAPI<{ success: boolean; message: string; user: { id: string; email: string; name: string; role: string; status: string }; token: string }>(
      '/auth/dev-login', { method: 'POST', body: JSON.stringify({ email, password }) }
    ),
};

// ─── Admin User Management ──────────────────────────────────────

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export const apiAdminUsers = {
  getAll: () =>
    fetchAPI<{ success: boolean; users: AdminUser[] }>('/admin/users'),
  create: (data: { name: string; email: string; password: string; role?: string }) =>
    fetchAPI<{ success: boolean; user: AdminUser; token?: string }>('/admin/users', {
      method: 'POST', body: JSON.stringify(data),
    }),
  update: (id: string, data: Partial<AdminUser>) =>
    fetchAPI<{ success: boolean; user: AdminUser }>(`/admin/users/${id}`, {
      method: 'PUT', body: JSON.stringify(data),
    }),
  delete: (id: string) =>
    fetchAPI<{ success: boolean; message: string }>(`/admin/users/${id}`, {
      method: 'DELETE',
    }),
  resetPassword: (id: string, password: string) =>
    fetchAPI<{ success: boolean; message: string }>(`/admin/users/${id}/reset-password`, {
      method: 'POST', body: JSON.stringify({ password }),
    }),
};

// ─── Guides ─────────────────────────────────────────────────────

export const apiGuides = {
  getAll: () => fetchAPI<{ success: boolean; guides: unknown[] }>('/guides'),
  getById: (id: string) => fetchAPI<{ success: boolean; guide: unknown }>(`/guides/${id}`),
  update: (id: string, data: Record<string, unknown>) =>
    fetchAPI(`/guides/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggleAvailability: (id: string, status: string) =>
    fetchAPI(`/guides/${id}/availability`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  blockDate: (id: string, date: string, reason?: string) =>
    fetchAPI(`/guides/${id}/block-date`, { method: 'POST', body: JSON.stringify({ date, reason }) }),
  unblockDate: (id: string, date: string) =>
    fetchAPI(`/guides/${id}/block-date/${date}`, { method: 'DELETE' }),
  getCalendar: (id: string) =>
    fetchAPI<{ success: boolean; blockedDates: unknown[]; allocations: unknown[] }>(`/guides/${id}/calendar`),
};

// ─── Agencies ───────────────────────────────────────────────────

export const apiAgencies = {
  getAll: () => fetchAPI<{ success: boolean; agencies: unknown[] }>('/agencies'),
  getById: (id: string) => fetchAPI<{ success: boolean; agency: unknown }>(`/agencies/${id}`),
  update: (id: string, data: Record<string, unknown>) =>
    fetchAPI(`/agencies/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
};

interface CreateJobResponse {
  success: boolean;
  message?: string;
  job: { id: string } & Record<string, unknown>;
  matchedCount?: number;
  notifiedCount?: number;
}

// ─── Jobs ───────────────────────────────────────────────────────

export const apiJobs = {
  create: (data: Record<string, unknown>) =>
    fetchAPI<CreateJobResponse>('/jobs', { method: 'POST', body: JSON.stringify(data) }),
  getAll: () => fetchAPI<{ success: boolean; jobs: unknown[] }>('/jobs'),
  getById: (id: string) => fetchAPI<{ success: boolean; job: unknown }>(`/jobs/${id}`),
  update: (id: string, data: Record<string, unknown>) =>
    fetchAPI(`/jobs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  cancel: (id: string) => fetchAPI(`/jobs/${id}`, { method: 'DELETE' }),
  findMatches: (id: string) =>
    fetchAPI<{ success: boolean; matches: unknown[] }>(`/jobs/${id}/find-matches`, { method: 'POST' }),
  selectGuide: (id: string, guideId: string) =>
    fetchAPI(`/jobs/${id}/select-guide`, { method: 'POST', body: JSON.stringify({ guideId }) }),
  complete: (id: string) =>
    fetchAPI(`/jobs/${id}/complete`, { method: 'PATCH' }),
};

// ─── Allocations ────────────────────────────────────────────────

export const apiAllocations = {
  getAll: () => fetchAPI<{ success: boolean; allocations: unknown[] }>('/allocations'),
  getById: (id: string) => fetchAPI<{ success: boolean; allocation: unknown }>(`/allocations/${id}`),
  accept: (id: string) => fetchAPI(`/allocations/${id}/accept`, { method: 'PATCH' }),
  reject: (id: string) => fetchAPI(`/allocations/${id}/reject`, { method: 'PATCH' }),
  complete: (id: string) => fetchAPI(`/allocations/${id}/complete`, { method: 'PATCH' }),
};

// ─── Notifications ──────────────────────────────────────────────

export const apiNotifications = {
  getAll: () => fetchAPI<{ success: boolean; notifications: unknown[] }>('/notifications'),
  markRead: (id: string) =>
    fetchAPI(`/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: (recipientId: string) =>
    fetchAPI('/notifications/read-all', { method: 'PATCH', body: JSON.stringify({ recipientId }) }),
};

// ─── Admin (Management) ─────────────────────────────────────────

export const apiAdmin = {
  getStats: () => fetchAPI<{ success: boolean; stats: Record<string, number> }>('/admin/stats'),
  getGuides: () => fetchAPI<{ success: boolean; guides: unknown[] }>('/admin/guides'),
  getAgencies: () => fetchAPI<{ success: boolean; agencies: unknown[] }>('/admin/agencies'),
  getJobs: () => fetchAPI<{ success: boolean; jobs: unknown[] }>('/admin/jobs'),
  getAllocations: () => fetchAPI<{ success: boolean; allocations: unknown[] }>('/admin/allocations'),
  approveGuide: (id: string) =>
    fetchAPI(`/admin/guides/${id}/approve`, { method: 'POST' }),
  rejectGuide: (id: string) =>
    fetchAPI(`/admin/guides/${id}/reject`, { method: 'POST' }),
  deactivateGuide: (id: string) =>
    fetchAPI(`/admin/guides/${id}/deactivate`, { method: 'POST' }),
  approveAgency: (id: string) =>
    fetchAPI(`/admin/agencies/${id}/approve`, { method: 'POST' }),
  rejectAgency: (id: string) =>
    fetchAPI(`/admin/agencies/${id}/reject`, { method: 'POST' }),
  deactivateAgency: (id: string) =>
    fetchAPI(`/admin/agencies/${id}/deactivate`, { method: 'POST' }),
  getReports: (type: string, startDate?: string, endDate?: string) => {
    let endpoint = `/admin/reports/${type}`;
    const params = new URLSearchParams();
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    const qs = params.toString();
    if (qs) endpoint += `?${qs}`;
    return fetchAPI<{ success: boolean; data: { items: unknown[]; summary: Record<string, unknown> }; count: number }>(endpoint);
  },
  systemCheck: () =>
    fetchAPI<{ success: boolean; status: string; checks: unknown[] }>('/admin/system-check'),
  // Audit logs
  getAuditLogs: (params?: { limit?: number; action?: string; resource?: string }) => {
    const query = new URLSearchParams();
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.action) query.set('action', params.action);
    if (params?.resource) query.set('resource', params.resource);
    const qs = query.toString();
    return fetchAPI<{ success: boolean; logs: Array<{ id: string; adminId: string; adminName: string; adminEmail: string; action: string; resource: string; resourceId?: string; details: string; timestamp: string }> }>(`/admin/audit-logs${qs ? `?${qs}` : ''}`);
  },
  // System settings
  getSettings: () =>
    fetchAPI<{ success: boolean; settings: Array<{ id: string; key: string; value: string | string[] | Record<string, unknown>; type: string; label: string; description: string; updatedAt: string; updatedBy: string }> }>('/admin/settings'),
  updateSetting: (key: string, data: Record<string, unknown>) =>
    fetchAPI(`/admin/settings/${key}`, { method: 'PUT', body: JSON.stringify(data) }),
  seedDefaultSettings: () =>
    fetchAPI('/admin/settings/seed-defaults', { method: 'POST' }),
  // Reviews
  getReviews: () =>
    fetchAPI<{ success: boolean; reviews: Array<{ id: string; guideId: string; guideName: string; jobTitle: string; agencyName: string; guestName: string; rating: number; comment: string; createdAt: string }> }>('/admin/reviews'),
  deleteReview: (id: string) =>
    fetchAPI(`/admin/reviews/${id}`, { method: 'DELETE' }),
  // Manual allocation
  manualAssign: (data: { jobId: string; guideId: string; agencyId?: string; reason?: string }) =>
    fetchAPI('/admin/allocations/manual-assign', { method: 'POST', body: JSON.stringify(data) }),
  overrideAllocationStatus: (id: string, status: string) =>
    fetchAPI(`/admin/allocations/${id}/override-status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  // Full CRUD for guides, agencies, jobs
  updateGuide: (id: string, data: Record<string, unknown>) =>
    fetchAPI(`/admin/guides/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteGuide: (id: string) =>
    fetchAPI(`/admin/guides/${id}`, { method: 'DELETE' }),
  updateAgency: (id: string, data: Record<string, unknown>) =>
    fetchAPI(`/admin/agencies/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteAgency: (id: string) =>
    fetchAPI(`/admin/agencies/${id}`, { method: 'DELETE' }),
  updateJob: (id: string, data: Record<string, unknown>) =>
    fetchAPI(`/admin/jobs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteJob: (id: string) =>
    fetchAPI(`/admin/jobs/${id}`, { method: 'DELETE' }),
  // Pending summary
  getPendingSummary: () =>
    fetchAPI<{ success: boolean; pending: { guides: number; agencies: number; total: number } }>('/admin/pending-summary'),
};

// ─── SMS ────────────────────────────────────────────────────────

export const apiSms = {
  send: (to: string, message: string) =>
    fetchAPI<{ success: boolean; sid?: string; message: string }>('/sms/send', {
      method: 'POST',
      body: JSON.stringify({ to, message, apiKey: SMS_API_KEY }),
    }),
  batch: (messages: Array<{ to: string; message: string }>) =>
    fetchAPI<{ success: boolean; sent: number; failed: number; total: number }>('/sms/batch', {
      method: 'POST',
      body: JSON.stringify({ messages, apiKey: SMS_API_KEY }),
    }),
};
