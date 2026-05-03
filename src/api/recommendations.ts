import type { RecommendationModel, RecommendationResponse } from '~/models/recommendation'

import { request } from '~/utils/request'

export interface GetRecommendationsParams {
  page?: number
  size?: number
  type?: 'all' | 'site' | 'article' | 'app'
  isPublished?: boolean
  isFeatured?: boolean
}

export interface RecommendationPayload {
  title: string
  url: string
  type: 'site' | 'article' | 'app'
  sourceName?: string | null
  description?: string | null
  cover?: string | null
  tags?: string[]
  isPublished?: boolean
  isFeatured?: boolean
  order?: number
}

export const recommendationsApi = {
  getList: (params?: GetRecommendationsParams) =>
    request.get<RecommendationResponse>('/recommendations/admin/list', { params }),

  getPublicList: (params?: GetRecommendationsParams) =>
    request.get<RecommendationResponse>('/recommendations', { params }),

  getFeatured: () => request.get<RecommendationModel[]>('/recommendations/featured'),

  getById: (id: string) =>
    request.get<RecommendationModel>(`/recommendations/${id}`),

  create: (data: RecommendationPayload) =>
    request.post<RecommendationModel>('/recommendations', { data }),

  update: (id: string, data: RecommendationPayload) =>
    request.put<RecommendationModel>(`/recommendations/${id}`, { data }),

  patch: (id: string, data: Partial<RecommendationPayload>) =>
    request.patch<RecommendationModel>(`/recommendations/${id}`, { data }),

  patchPublish: (id: string, isPublished: boolean) =>
    request.patch<RecommendationModel>(`/recommendations/${id}/publish`, {
      data: { isPublished },
    }),

  sort: (ids: string[]) =>
    request.put<{ success: boolean }>('/recommendations/order', { data: { ids } }),

  delete: (id: string) => request.delete<void>(`/recommendations/${id}`),
}
