export const MOVIE_TYPE_OPTIONS = [
  { label: '动画电影', value: 'animation_movie' },
  { label: '电影', value: 'movie' },
  { label: '韩剧', value: 'k_drama' },
  { label: '日剧', value: 'j_drama' },
  { label: '港剧', value: 'hk_drama' },
  { label: '国产剧', value: 'cn_drama' },
  { label: '美剧', value: 'us_drama' },
  { label: '布袋戏', value: 'budaxi' },
  { label: '动画', value: 'animation' },
] as const

export type MovieType = (typeof MOVIE_TYPE_OPTIONS)[number]['value']

export interface MovieModel {
  id: string
  title: string
  originalTitle?: string | null
  poster?: string | null
  year?: string | null
  href: string
  type?: MovieType | null
  genres: string[]
  doubanRating?: number | null
  personalRating?: number | null
  watchedAt?: string | null
  note?: string | null
  order: number
  isPublished: boolean
  created: string
  updated?: string
}
