import type { PaginateResult } from '@mx-space/api-client'

export const RECOMMENDATION_TYPE_OPTIONS = [
  { label: '站点', value: 'site' },
  { label: '文章', value: 'article' },
  { label: '应用', value: 'app' },
] as const

export type RecommendationType =
  (typeof RECOMMENDATION_TYPE_OPTIONS)[number]['value']

export interface RecommendationModel {
  id: string
  title: string
  url: string
  type: RecommendationType
  sourceName?: string | null
  description?: string | null
  cover?: string | null
  tags: string[]
  isPublished: boolean
  isFeatured: boolean
  order: number
  created: string
  updated?: string
}

export type RecommendationResponse = PaginateResult<RecommendationModel>
