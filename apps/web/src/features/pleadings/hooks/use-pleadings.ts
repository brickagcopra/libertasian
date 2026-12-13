'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { apiClient } from '@/lib/api-client';
import type {
  PleadingListResponse,
  PleadingDetailResponse,
  PleadingDetail,
  PleadingListItem,
  PleadingFilters,
  GeneratePleadingInput,
  PleadingTemplateListResponse,
  PleadingTemplateDetailResponse,
  PleadingTemplateDetail,
  PracticeAreaCatalogResponse,
  TemplateFilters,
} from '../types';

export function usePleadings(
  params?: PleadingFilters,
  options?: { enabled?: boolean },
) {
  return useQuery({
    queryKey: ['pleadings', params],
    queryFn: async () => {
      const queryParams: Record<string, string> = {
        limit: String(params?.limit ?? 20),
      };
      if (params?.status) queryParams['status'] = params.status;
      if (params?.templateId) queryParams['templateId'] = params.templateId;
      if (params?.category) queryParams['category'] = params.category;
      if (params?.practiceArea) queryParams['practiceArea'] = params.practiceArea;
      if (params?.matterId) queryParams['matterId'] = params.matterId;
      if (params?.cursor) queryParams['cursor'] = params.cursor;

      return apiClient.get<PleadingListResponse>('/pleadings', { params: queryParams });
    },
    enabled: options?.enabled ?? true,
  });
}

export function usePleading(id: string | null) {
  return useQuery({
    queryKey: ['pleading', id],
    queryFn: async () => {
      const res = await apiClient.get<PleadingDetailResponse>(`/pleadings/${id}`);
      return res.data;
    },
    enabled: !!id,
    refetchInterval: (query) => {
      const pleading = query.state.data as PleadingDetail | undefined;
      if (pleading && (pleading.status === 'pending' || pleading.status === 'generating')) {
        return 3000;
      }
      return false;
    },
  });
}

export function usePleadingTemplates(
  filters: TemplateFilters = {},
  options?: { enabled?: boolean },
) {
  const q = filters.q?.trim() ?? '';
  const params: Record<string, string> = {};
  if (filters.category) params['category'] = filters.category;
  if (filters.practiceArea) params['practiceArea'] = filters.practiceArea;
  // The API rejects 1-character searches; below that, list without one.
  if (q.length >= 2) params['q'] = q;

  return useQuery({
    queryKey: ['pleading-templates', params],
    queryFn: () =>
      apiClient.get<PleadingTemplateListResponse>('/pleadings/templates', { params }),
    enabled: options?.enabled ?? true,
    staleTime: 5 * 60 * 1000,
  });
}

/** Practice-area catalog with active template counts. */
export function usePracticeAreas(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ['pleading-practice-areas'],
    queryFn: async () => {
      const res = await apiClient.get<PracticeAreaCatalogResponse>(
        '/pleadings/practice-areas',
      );
      return res.data;
    },
    enabled: options?.enabled ?? true,
    staleTime: 10 * 60 * 1000,
  });
}

export function usePleadingTemplate(id: string | null) {
  return useQuery({
    queryKey: ['pleading-template', id],
    queryFn: async () => {
      const res = await apiClient.get<PleadingTemplateDetailResponse>(`/pleadings/templates/${id}`);
      return res.data;
    },
    enabled: !!id,
  });
}

export function useGeneratePleading() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: GeneratePleadingInput) =>
      apiClient.post<{ success: boolean; data: PleadingListItem }>(
        '/pleadings/generate',
        data,
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pleadings'] });
    },
  });
}

export function useDeletePleading() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => apiClient.delete(`/pleadings/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pleadings'] });
    },
  });
}
