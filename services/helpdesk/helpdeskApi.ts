import { HelpDeskStateSnapshot } from '../../types/helpdesk';

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

async function safeRequest<T>(url: string, options?: RequestInit): Promise<ApiEnvelope<T> | null> {
  if (typeof fetch === 'undefined') return null;
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
      ...options,
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    return (await res.json()) as ApiEnvelope<T>;
  } catch {
    return null;
  }
}

export const helpdeskApi = {
  async fetchSnapshot(): Promise<HelpDeskStateSnapshot | null> {
    const res = await safeRequest<HelpDeskStateSnapshot>('/api/helpdesk/snapshot');
    return res?.success && res.data ? res.data : null;
  },

  async syncSnapshot(snapshot: HelpDeskStateSnapshot): Promise<boolean> {
    const res = await safeRequest<{ synced: boolean }>('/api/helpdesk/snapshot', {
      method: 'PUT',
      body: JSON.stringify(snapshot),
    });
    return Boolean(res?.success);
  },

  async checkHealth(): Promise<boolean> {
    const res = await safeRequest<{ status: string }>('/api/helpdesk/health');
    return Boolean(res?.success);
  },
};
