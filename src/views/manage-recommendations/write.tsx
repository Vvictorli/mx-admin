import { ArrowLeft, ExternalLink, Save, Trash2 } from 'lucide-vue-next'
import {
  NButton,
  NCard,
  NDynamicTags,
  NForm,
  NFormItem,
  NImage,
  NInput,
  NInputNumber,
  NSelect,
  NSwitch,
} from 'naive-ui'
import { computed, defineComponent, onMounted, reactive, ref, watchEffect } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue-sonner'

import type { RecommendationPayload } from '~/api/recommendations'
import { recommendationsApi } from '~/api/recommendations'
import { HeaderActionButton } from '~/components/button/header-action-button'
import { useLayout } from '~/layouts/content'
import {
  RECOMMENDATION_TYPE_OPTIONS,
  type RecommendationModel,
} from '~/models/recommendation'
import { RouteName } from '~/router/name'

type RecommendationForm = {
  id?: string
  title: string
  url: string
  type: RecommendationModel['type']
  sourceName: string
  description: string
  cover: string
  tags: string[]
  isPublished: boolean
  isFeatured: boolean
  order: number
}

const createDefaultForm = (): RecommendationForm => ({
  title: '',
  url: '',
  type: 'site',
  sourceName: '',
  description: '',
  cover: '',
  tags: [],
  isPublished: true,
  isFeatured: false,
  order: 0,
})

export default defineComponent({
  name: 'ManageRecommendationWriteView',
  setup() {
    const router = useRouter()
    const { setTitle, setActions } = useLayout()

    const form = reactive<RecommendationForm>(createDefaultForm())
    const loading = ref(false)
    const deleting = ref(false)

    const currentId = computed(() => {
      const id = router.currentRoute.value.query.id
      return typeof id === 'string' ? id : undefined
    })

    const previewHref = computed(() => form.url || undefined)
    const previewCover = computed(() => form.cover || undefined)

    const toPayload = (): RecommendationPayload | null => {
      if (!form.title.trim()) {
        toast.error('标题不能为空')
        return null
      }
      if (!form.url.trim()) {
        toast.error('链接不能为空')
        return null
      }

      return {
        title: form.title.trim(),
        url: form.url.trim(),
        type: form.type,
        sourceName: form.sourceName.trim() || null,
        description: form.description.trim() || null,
        cover: form.cover.trim() || null,
        tags: form.tags,
        isPublished: form.isPublished,
        isFeatured: form.isFeatured,
        order: form.order,
      }
    }

    const hydrate = (data: RecommendationModel) => {
      form.id = data.id
      form.title = data.title || ''
      form.url = data.url || ''
      form.type = data.type
      form.sourceName = data.sourceName || ''
      form.description = data.description || ''
      form.cover = data.cover || ''
      form.tags = data.tags || []
      form.isPublished = data.isPublished ?? true
      form.isFeatured = data.isFeatured ?? false
      form.order = data.order || 0
    }

    const fetchRecommendation = async () => {
      if (!currentId.value) return
      loading.value = true
      try {
        const item = await recommendationsApi.getById(currentId.value)
        hydrate(item)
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
          await recommendationsApi.update(currentId.value, payload)
          toast.success('更新成功')
        } else {
          const created = await recommendationsApi.create(payload)
          toast.success('创建成功')
          router.replace({
            name: RouteName.EditRecommendation,
            query: { id: created.id },
          })
        }
        router.push({ name: RouteName.ListRecommendation, query: { page: 1 } })
      } finally {
        loading.value = false
      }
    }

    const handleDelete = async () => {
      if (!currentId.value) return
      deleting.value = true
      try {
        await recommendationsApi.delete(currentId.value)
        toast.success('删除成功')
        router.push({ name: RouteName.ListRecommendation, query: { page: 1 } })
      } finally {
        deleting.value = false
      }
    }

    onMounted(fetchRecommendation)

    watchEffect(() => {
      setTitle(currentId.value ? '编辑推荐' : '新增推荐')
      setActions(
        <>
          <HeaderActionButton
            to={{ name: RouteName.ListRecommendation, query: { page: 1 } }}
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
        <NCard bordered={false} class="rounded-naive border border-neutral-200 dark:border-neutral-800">
          <NForm labelPlacement="top">
            <div class="grid gap-4 md:grid-cols-[minmax(0,1fr)_180px]">
              <NFormItem label="标题" required>
                <NInput value={form.title} onUpdateValue={(value) => { form.title = value }} />
              </NFormItem>
              <NFormItem label="类型" required>
                <NSelect
                  value={form.type}
                  options={RECOMMENDATION_TYPE_OPTIONS as any}
                  onUpdateValue={(value) => {
                    form.type = value
                  }}
                />
              </NFormItem>
            </div>

            <NFormItem label="跳转链接" required>
              <NInput value={form.url} onUpdateValue={(value) => { form.url = value }} />
            </NFormItem>

            <div class="grid gap-4 md:grid-cols-[minmax(0,1fr)_140px]">
              <NFormItem label="来源名称">
                <NInput value={form.sourceName} placeholder="例如：CSS-Tricks / 知乎专栏 / Raycast" onUpdateValue={(value) => { form.sourceName = value }} />
              </NFormItem>
              <NFormItem label="排序值">
                <NInputNumber
                  value={form.order}
                  min={0}
                  step={1}
                  class="w-full"
                  onUpdateValue={(value) => {
                    form.order = value || 0
                  }}
                />
              </NFormItem>
            </div>

            <NFormItem label="封面图">
              <NInput value={form.cover} placeholder="https://..." onUpdateValue={(value) => { form.cover = value }} />
            </NFormItem>

            <NFormItem label="一句话推荐">
              <NInput
                type="textarea"
                rows={5}
                value={form.description}
                placeholder="写下你为什么愿意把它留在这里。"
                onUpdateValue={(value) => {
                  form.description = value
                }}
              />
            </NFormItem>

            <NFormItem label="标签">
              <NDynamicTags
                value={form.tags}
                onUpdateValue={(value) => {
                  form.tags = value
                }}
              />
            </NFormItem>

            <div class="grid gap-4 md:grid-cols-2">
              <NFormItem label="首页精选">
                <NSwitch
                  value={form.isFeatured}
                  onUpdateValue={(value) => {
                    form.isFeatured = value
                  }}
                />
              </NFormItem>
              <NFormItem label="发布状态">
                <NSwitch
                  value={form.isPublished}
                  onUpdateValue={(value) => {
                    form.isPublished = value
                  }}
                />
              </NFormItem>
            </div>
          </NForm>
        </NCard>

        <NCard bordered={false} class="rounded-naive border border-neutral-200 dark:border-neutral-800">
          <div class="space-y-4">
            <div>
              <div class="mb-2 text-sm font-medium text-neutral-900 dark:text-neutral-100">
                预览
              </div>
              <div class="text-xs text-neutral-500 dark:text-neutral-400">
                保持语气平静、克制，更像把珍藏放进书架，而不是做工具目录。
              </div>
            </div>

            {previewCover.value ? (
              <NImage
                src={previewCover.value}
                class="w-full overflow-hidden rounded-xl border border-neutral-200 object-cover dark:border-neutral-800"
              />
            ) : (
              <div class="flex h-40 items-center justify-center rounded-xl border border-dashed border-neutral-300 text-sm text-neutral-400 dark:border-neutral-700">
                暂无封面
              </div>
            )}

            <div class="space-y-2">
              <div class="text-base font-medium text-neutral-900 dark:text-neutral-100">
                {form.title || '推荐标题'}
              </div>
              <div class="text-xs text-neutral-500 dark:text-neutral-400">
                {form.sourceName || '来源名称'}
              </div>
              <div class="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
                {form.description || '一句轻一点的推荐语，会让这个条目显得更像私人收藏。'}
              </div>
              <div class="flex flex-wrap gap-1">
                {form.tags.length ? (
                  form.tags.map((tag) => (
                    <span class="rounded-full border border-neutral-200 px-2 py-0.5 text-xs text-neutral-500 dark:border-neutral-700 dark:text-neutral-300">
                      {tag}
                    </span>
                  ))
                ) : (
                  <span class="text-xs text-neutral-400">还没有标签</span>
                )}
              </div>
            </div>
          </div>
        </NCard>
      </div>
    )
  },
})
