import type {
  AIAnalysisResult,
  AnalyticsResponse,
  ComplaintRecord,
  ComplaintStatus,
  DepartmentName,
  DuplicateCandidate,
  Language,
  PriorityLevel,
} from '../types';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getHealth: () =>
    requestJson<{ status: string; aiMode: 'gemini' | 'local-fallback'; model: string; complaintsCount: number }>(
      '/api/health',
    ),

  getComplaints: (params?: Record<string, string>) => {
    const qs = params ? new URLSearchParams(params).toString() : '';
    return requestJson<{ complaints: ComplaintRecord[] }>(`/api/complaints${qs ? `?${qs}` : ''}`);
  },

  getComplaint: (id: string) =>
    requestJson<{ complaint: ComplaintRecord; duplicates: DuplicateCandidate[] }>(
      `/api/complaints/${encodeURIComponent(id)}`,
    ),

  analyzePreview: (payload: {
    text: string;
    language: Language;
    imageDataUrl?: string | null;
    ward?: string;
    address?: string;
    lat?: number;
    lng?: number;
  }) =>
    requestJson<{ analysis: AIAnalysisResult; duplicates: DuplicateCandidate[] }>('/api/ai/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createComplaint: (payload: {
    citizenName: string;
    citizenPhone?: string;
    language: Language;
    originalText: string;
    ward: string;
    address: string;
    lat: number;
    lng: number;
    imageDataUrl?: string | null;
    linkDuplicateId?: string | null;
  }) =>
    requestJson<{ complaint: ComplaintRecord; duplicates: DuplicateCandidate[] }>('/api/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  assignComplaint: (
    id: string,
    payload: {
      assignedDepartment?: DepartmentName;
      assignedOfficer?: string;
      priority?: PriorityLevel;
      status?: ComplaintStatus;
      duplicateOfId?: string | null;
    },
  ) =>
    requestJson<{ complaint: ComplaintRecord }>(`/api/complaints/${encodeURIComponent(id)}/assign`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  officerUpdate: (
    id: string,
    payload: {
      status: ComplaintStatus;
      officerNotes?: string;
      afterImageDataUrl?: string | null;
    },
  ) =>
    requestJson<{ complaint: ComplaintRecord }>(`/api/complaints/${encodeURIComponent(id)}/officer-update`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  verifyComplaint: (id: string) =>
    requestJson<{ complaint: ComplaintRecord }>(`/api/complaints/${encodeURIComponent(id)}/verify`, {
      method: 'POST',
    }),

  getAnalytics: () => requestJson<AnalyticsResponse>('/api/analytics'),
};
