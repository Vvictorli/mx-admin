import { ArrowLeft, ExternalLink, Save, Trash2 } from 'lucide-vue-next'
import {
  NButton,
  NCard,
  NDatePicker,
  NDynamicTags,
  NForm,
  NFormItem,
  NImage,
  NInput,
  NInputNumber,
  NPopconfirm,
  NSelect,
  NSpace,
  NSwitch,
} from 'naive-ui'
import {
  computed,
  defineComponent,
  onMounted,
  reactive,
  ref,
  watchEffect,
} from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import type { MoviePayload } from '~/api/movies'
import type { MovieModel } from '~/models/movie'

import { moviesApi } from '~/api/movies'
import { HeaderActionButton } from '~/components/button/header-action-button'
import { useLayout } from '~/layouts/content'
import { MOVIE_TYPE_OPTIONS } from '~/models/movie'
import { RouteName } from '~/router/name'

type MovieForm = {
  id?: string
  title: string
  originalTitle: string
  poster: string
  year: string
  href: string
  type: MovieModel['type']
  genres: string[]
  doubanRating: number | null
  personalRating: number | null
  watchedAt: string | null
  note: string
  order: number
  isPublished: boolean
}

const createDefaultForm = (): MovieForm => ({
  title: '',
  originalTitle: '',
  poster: '',
  year: '',
  href: '',
  type: null,
  genres: [],
  doubanRating: null,
  personalRating: null,
  watchedAt: null,
  note: '',
  order: 0,
  isPublished: true,
})

export default defineComponent({
  name: 'ManageMovieWriteView',
  setup() {
    const router = useRouter()
    const { setTitle, setActions } = useLayout()

    const form = reactive<MovieForm>(createDefaultForm())
    const loading = ref(false)
    const deleting = ref(false)

    const currentId = computed(() => {
      const id = router.currentRoute.value.query.id
      return typeof id === 'string' ? id : undefined
    })

    const watchedAtTimestamp = computed<number | null>({
      get() {
        return form.watchedAt ? new Date(form.watchedAt).getTime() : null
      },
      set(value) {
        form.watchedAt =
          typeof value === 'number' ? new Date(value).toISOString() : null
      },
    })

    const previewHref = computed(() => form.href || undefined)

    const toPayload = (): MoviePayload | null => {
      if (!form.title.trim()) {
        toast.error('标题不能为空')
        return null
      }
      if (!form.href.trim()) {
        toast.error('链接不能为空')
        return null
      }

      return {
        title: form.title.trim(),
        originalTitle: form.originalTitle.trim() || null,
        poster: form.poster.trim() || null,
        year: form.year.trim() || null,
        href: form.href.trim(),
        type: form.type || null,
        genres: form.genres,
        doubanRating: form.doubanRating,
        personalRating: form.personalRating,
        watchedAt: form.watchedAt,
        note: form.note.trim() || null,
        order: form.order,
        isPublished: form.isPublished,
      }
    }

    const hydrate = (data: MovieModel) => {
      form.id = data.id
      form.title = data.title || ''
      form.originalTitle = data.originalTitle || ''
      form.poster = data.poster || ''
      form.year = data.year || ''
      form.href = data.href || ''
      form.type = data.type || null
      form.genres = data.genres || []
      form.doubanRating = data.doubanRating ?? null
      form.personalRating = data.personalRating ?? null
      form.watchedAt = data.watchedAt || null
      form.note = data.note || ''
      form.order = data.order || 0
      form.isPublished = data.isPublished ?? true
    }

    const fetchMovie = async () => {
      if (!currentId.value) return
      loading.value = true
      try {
        const movie = await moviesApi.getById(currentId.value)
        hydrate(movie)
      } finally {
        loading.value = false
      }
    }

    const handleSubmit = async () => {
      const payload = toPayload()
      if (!payload) return

      loading.value = true
      try {
        if (currentId.value) {
          await moviesApi.update(currentId.value, payload)
          toast.success('更新成功')
        } else {
          const created = await moviesApi.create(payload)
          toast.success('创建成功')
          router.replace({
            name: RouteName.EditMovie,
            query: { id: created.id },
          })
        }
        router.push({ name: RouteName.ListMovie, query: { page: 1 } })
      } finally {
        loading.value = false
      }
    }

    const handleDelete = async () => {
      if (!currentId.value) return
      deleting.value = true
      try {
        await moviesApi.delete(currentId.value)
        toast.success('删除成功')
        router.push({ name: RouteName.ListMovie, query: { page: 1 } })
      } finally {
        deleting.value = false
      }
    }

    onMounted(fetchMovie)

    watchEffect(() => {
      setTitle(currentId.value ? '编辑作品' : '新增作品')
      setActions(
        <>
          <HeaderActionButton
            to={{ name: RouteName.ListMovie, query: { page: 1 } }}
            icon={<ArrowLeft />}
            name="返回列表"
          />
          {previewHref.value && (
            <HeaderActionButton
              icon={<ExternalLink />}
              name="打开链接"
              onClick={() => {
                window.open(previewHref.value, '_blank', 'noopener,noreferrer')
              }}
            />
          )}
          {currentId.value && (
            <HeaderActionButton
              icon={<Trash2 />}
              name="删除"
              variant="error"
              onClick={handleDelete}
              disabled={deleting.value}
            />
          )}
          <HeaderActionButton
            icon={<Save />}
            name="保存"
            variant="primary"
            onClick={handleSubmit}
            disabled={loading.value}
          />
        </>,
      )
    })

    return () => (
      <div class="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <NCard
          bordered={false}
          class="rounded-naive border border-neutral-200 dark:border-neutral-800"
        >
          <NForm labelPlacement="top">
            <div class="grid gap-4 md:grid-cols-2">
              <NFormItem label="标题" required>
                <NInput
                  value={form.title}
                  onUpdateValue={(value) => {
                    form.title = value
                  }}
                />
              </NFormItem>
              <NFormItem label="原始标题">
                <NInput
                  value={form.originalTitle}
                  onUpdateValue={(value) => {
                    form.originalTitle = value
                  }}
                />
              </NFormItem>
            </div>

            <div class="grid gap-4 md:grid-cols-[minmax(0,1fr)_120px_180px]">
              <NFormItem label="跳转链接" required>
                <NInput
                  value={form.href}
                  onUpdateValue={(value) => {
                    form.href = value
                  }}
                />
              </NFormItem>
              <NFormItem label="年份">
                <NInput
                  value={form.year}
                  placeholder="2024"
                  onUpdateValue={(value) => {
                    form.year = value
                  }}
                />
              </NFormItem>
              <NFormItem label="类型">
                <NSelect
                  value={form.type}
                  options={MOVIE_TYPE_OPTIONS as any}
                  clearable
                  onUpdateValue={(value) => {
                    form.type = value
                  }}
                />
              </NFormItem>
            </div>

            <NFormItem label="海报地址">
              <NInput
                value={form.poster}
                onUpdateValue={(value) => {
                  form.poster = value
                }}
              />
            </NFormItem>

            <NFormItem label="类别标签">
              <NDynamicTags
                value={form.genres}
                onUpdateValue={(value) => {
                  form.genres = value
                }}
              />
            </NFormItem>

            <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <NFormItem label="豆瓣评分">
                <NInputNumber
                  value={form.doubanRating}
                  min={0}
                  max={10}
                  step={0.1}
                  precision={1}
                  clearable
                  class="w-full"
                  onUpdateValue={(value) => {
                    form.doubanRating = value
                  }}
                />
              </NFormItem>
              <NFormItem label="我的评分">
                <NInputNumber
                  value={form.personalRating}
                  min={0}
                  max={5}
                  step={1}
                  precision={0}
                  clearable
                  class="w-full"
                  onUpdateValue={(value) => {
                    form.personalRating = value
                  }}
                />
              </NFormItem>
              <NFormItem label="观看时间">
                <NDatePicker
                  value={watchedAtTimestamp.value}
                  type="date"
                  clearable
                  class="w-full"
                  onUpdateValue={(value) => {
                    watchedAtTimestamp.value = value
                  }}
                />
              </NFormItem>
              <NFormItem label="排序值">
                <NInputNumber
                  value={form.order}
                  step={1}
                  class="w-full"
                  onUpdateValue={(value) => {
                    form.order = value || 0
                  }}
                />
              </NFormItem>
            </div>

            <NFormItem label="短评 / 备注">
              <NInput
                type="textarea"
                rows={6}
                value={form.note}
                onUpdateValue={(value) => {
                  form.note = value
                }}
              />
            </NFormItem>
          </NForm>
        </NCard>

        <div class="space-y-4">
          <NCard
            bordered={false}
            class="rounded-naive border border-neutral-200 dark:border-neutral-800"
          >
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                  发布状态
                </span>
                <NSwitch
                  value={form.isPublished}
                  onUpdateValue={(value) => {
                    form.isPublished = value
                  }}
                />
              </div>
              <p class="text-xs leading-6 text-neutral-500 dark:text-neutral-400">
                关闭后这条作品只在后台可见，不会出现在前台光影列表。
              </p>
            </div>
          </NCard>

          <NCard
            bordered={false}
            class="rounded-naive border border-neutral-200 dark:border-neutral-800"
          >
            <div class="space-y-3">
              <div class="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                海报预览
              </div>
              {form.poster ? (
                <NImage
                  src={form.poster}
                  objectFit="cover"
                  class="overflow-hidden rounded-lg"
                />
              ) : (
                <div class="flex h-56 items-center justify-center rounded-lg bg-neutral-100 text-sm text-neutral-400 dark:bg-neutral-800 dark:text-neutral-500">
                  暂无海报
                </div>
              )}
            </div>
          </NCard>

          {currentId.value && (
            <NCard
              bordered={false}
              class="rounded-naive border border-neutral-200 dark:border-neutral-800"
            >
              <NSpace vertical>
                <span class="text-xs text-neutral-500 dark:text-neutral-400">
                  当前记录 ID
                </span>
                <code class="break-all text-xs text-neutral-700 dark:text-neutral-300">
                  {currentId.value}
                </code>
                <NPopconfirm
                  positiveText="取消"
                  negativeText="删除"
                  onNegativeClick={handleDelete}
                >
                  {{
                    trigger: () => (
                      <NButton
                        secondary
                        type="error"
                        block
                        loading={deleting.value}
                      >
                        删除当前作品
                      </NButton>
                    ),
                    default: () => '确定删除当前作品？',
                  }}
                </NPopconfirm>
              </NSpace>
            </NCard>
          )}
        </div>
      </div>
    )
  },
})
