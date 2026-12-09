import { api } from '../client';

export interface PulseCubeEvent {
  id: string;
  user?: string | null;
  user_profile_id?: string | null;
  membership_id?: string | null;
  member_name: string;
  member_number: string;
  member_phone: string;
  reason_code: string;
  category: string;
  action: string;
  source: string;
  message: string;
  suggested_fix: string;
  context: Record<string, any>;
  status: 'OPEN' | 'RESOLVED' | 'IGNORED';
  occurrences_count: number;
  first_seen_at: string;
  last_seen_at: string;
  resolved_by_name?: string | null;
  resolved_at?: string | null;
  resolution_note?: string;
  created_at: string;
  updated_at: string;
}

export interface PulseCubeSummary {
  open_count: number;
  resolved_count: number;
  ignored_count: number;
  by_category: Array<{ category: string; count: number }>;
  by_reason: Array<{ reason_code: string; count: number }>;
}

export interface PulseCubeListParams {
  status?: string;
  reason_code?: string;
  category?: string;
  search?: string;
  page?: number;
  page_size?: number;
}

export const pulsecubeApi = {
  list: async (params?: PulseCubeListParams): Promise<{ results: PulseCubeEvent[]; count: number }> => {
    const res = await api.get('/tenant/pulsecube-events/', { params });
    const data = res.data;
    if (Array.isArray(data)) return { results: data, count: data.length };
    return { results: data.results || [], count: data.count ?? (data.results || []).length };
  },

  summary: async (): Promise<PulseCubeSummary> => {
    const res = await api.get('/tenant/pulsecube-events/summary/');
    return res.data;
  },

  resolve: async (id: string, note?: string): Promise<PulseCubeEvent> => {
    const res = await api.post(`/tenant/pulsecube-events/${id}/resolve/`, note ? { note } : {});
    return res.data;
  },

  ignore: async (id: string, note?: string): Promise<PulseCubeEvent> => {
    const res = await api.post(`/tenant/pulsecube-events/${id}/ignore/`, note ? { note } : {});
    return res.data;
  },

  markParqComplete: async (
    id: string,
    note?: string,
  ): Promise<{ success: boolean; memberships_updated: string[]; events_resolved: number; message: string }> => {
    const res = await api.post(`/tenant/pulsecube-events/${id}/mark-parq-complete/`, note ? { note } : {});
    return res.data;
  },
};
