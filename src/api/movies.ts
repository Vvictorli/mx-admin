import type { PaginateResult } from '~/models/base'
import type { MovieModel, MovieType } from '~/models/movie'

import { request } from '~/utils/request'

export interface GetMoviesParams {
  page?: number
  size?: number
  type?: MovieType | 'all'
  genre?: string
  sort?: 'douban' | 'personal' | null
  order?: 'asc' | 'desc'
  isPublished?: boolean
}

export interface MoviePayload {
  title: string
  originalTitle?: string | null
  poster?: string | null
  year?: string | null
  href: string
  type?: MovieType | null
  genres?: string[]
  doubanRating?: number | null
  personalRating?: number | null
  watchedAt?: string | null
  note?: string | null
  order?: number
  isPublished?: boolean
}

export const moviesApi = {
  getList: (params?: GetMoviesParams) =>
    request.get<PaginateResult<MovieModel>>('/movies/admin/list', { params }),

  getPublicList: (params?: Omit<GetMoviesParams, 'isPublished'>) =>
    request.get<PaginateResult<MovieModel>>('/movies', { params }),

  getById: (id: string) => request.get<MovieModel>(`/movies/${id}`),

  create: (data: MoviePayload) => request.post<MovieModel>('/movies', { data }),

  update: (id: string, data: MoviePayload) =>
    request.put<MovieModel>(`/movies/${id}`, { data }),

  patch: (id: string, data: Partial<MoviePayload>) =>
    request.patch<MovieModel>(`/movies/${id}`, { data }),

  delete: (id: string) => request.delete<void>(`/movies/${id}`),

  patchPublish: (id: string, isPublished: boolean) =>
    request.patch<MovieModel>(`/movies/${id}/publish`, {
      data: { isPublished },
    }),

  reorder: (ids: string[]) =>
    request.put<{ success: boolean }>('/movies/order', { data: { ids } }),

  import: (items: MoviePayload[]) =>
    request.post<{ inserted: number; updated: number; total: number }>(
      '/movies/import',
      {
        data: { items },
      },
    ),
}
