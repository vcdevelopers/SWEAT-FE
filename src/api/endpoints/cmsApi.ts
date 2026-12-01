import { api } from '../client';
import { CMSBanner, ProgramCategoryMedia, CMSMediaAsset } from '@/types/cms';

export interface CMSBranchOption {
  id: string;
  name: string;
}

export interface CMSUploadResponse {
  url: string;
  file_name: string;
  media_type: 'VIDEO' | 'IMAGE' | 'AUDIO';
  file_size: number;
  mime_type?: string;
  file_id?: string | null;
}

interface PaginatedResponse<T> {
  results?: T[];
}

function unwrapList<T>(data: PaginatedResponse<T> | T[]): T[] {
  if (Array.isArray(data)) return data;
  return data?.results ?? [];
}

async function uploadMediaTo(endpoint: string, file: File, mediaType?: 'VIDEO' | 'IMAGE' | 'AUDIO'): Promise<CMSUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (mediaType) {
    formData.append('media_type', mediaType);
  }
  const res = await api.post<CMSUploadResponse>(endpoint, formData);
  return res.data;
}

export const cmsApi = {
  // --- Branches ---
  async getBranches(): Promise<CMSBranchOption[]> {
    const res = await api.get<PaginatedResponse<CMSBranchOption> | CMSBranchOption[]>('/tenant/branches/?status=ACTIVE');
    return unwrapList(res.data);
  },

  // --- Banners ---
  async getBanners(params?: { placement?: string; is_active?: boolean }): Promise<CMSBanner[]> {
    const res = await api.get<PaginatedResponse<CMSBanner> | CMSBanner[]>('/cms/banners/', params ? { params } : undefined);
    return unwrapList(res.data);
  },

  async createBanner(data: Partial<CMSBanner>): Promise<CMSBanner> {
    const res = await api.post<CMSBanner>('/cms/banners/', data);
    return res.data;
  },

  async updateBanner(id: string, data: Partial<CMSBanner>): Promise<CMSBanner> {
    const res = await api.patch<CMSBanner>(`/cms/banners/${id}/`, data);
    return res.data;
  },

  async deleteBanner(id: string): Promise<void> {
    await api.delete(`/cms/banners/${id}/`);
  },

  async reorderBanners(items: { id: string; display_order: number }[]): Promise<{ status: string; count: number }> {
    const res = await api.post<{ status: string; count: number }>('/cms/banners/reorder/', { items });
    return res.data;
  },

  async uploadBannerMedia(file: File, mediaType?: 'VIDEO' | 'IMAGE'): Promise<CMSUploadResponse> {
    return uploadMediaTo('/cms/banners/upload-media/', file, mediaType);
  },

  // --- Category Media ---
  async getCategories(params?: { is_active?: boolean }): Promise<ProgramCategoryMedia[]> {
    const res = await api.get<PaginatedResponse<ProgramCategoryMedia> | ProgramCategoryMedia[]>('/cms/categories/', params ? { params } : undefined);
    return unwrapList(res.data);
  },

  async updateCategoryMedia(id: string, data: Partial<ProgramCategoryMedia>): Promise<ProgramCategoryMedia> {
    const res = await api.patch<ProgramCategoryMedia>(`/cms/categories/${id}/`, data);
    return res.data;
  },

  async syncCategories(): Promise<{ status: string; created_count: number; total_categories: number }> {
    const res = await api.post<{ status: string; created_count: number; total_categories: number }>('/cms/categories/sync-categories/');
    return res.data;
  },

  async uploadCategoryMedia(file: File): Promise<CMSUploadResponse> {
    return uploadMediaTo('/cms/categories/upload-media/', file);
  },

  // --- Media Library ---
  async getMediaAssets(params?: { media_type?: string; search?: string }): Promise<CMSMediaAsset[]> {
    const res = await api.get<PaginatedResponse<CMSMediaAsset> | CMSMediaAsset[]>('/cms/media/', params ? { params } : undefined);
    return unwrapList(res.data);
  },

  async createMediaAsset(data: Partial<CMSMediaAsset>): Promise<CMSMediaAsset> {
    const res = await api.post<CMSMediaAsset>('/cms/media/', data);
    return res.data;
  },

  async updateMediaAsset(id: string, data: Partial<CMSMediaAsset>): Promise<CMSMediaAsset> {
    const res = await api.patch<CMSMediaAsset>(`/cms/media/${id}/`, data);
    return res.data;
  },

  async deleteMediaAsset(id: string): Promise<void> {
    await api.delete(`/cms/media/${id}/`);
  },

  async uploadLibraryMedia(file: File): Promise<CMSUploadResponse> {
    return uploadMediaTo('/cms/media/upload-media/', file);
  },
};
