import { ExternalLink, Eye, Pencil, Plus, Sparkles, Trash2 } from 'lucide-vue-next'
import {
  NButton,
  NSelect,
  NSpace,
  NTag,
  NTooltip,
} from 'naive-ui'
import type { TableColumns } from 'naive-ui/lib/data-table/src/interface'
import { computed, defineComponent, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { toast } from 'vue-sonner'

import { recommendationsApi } from '~/api/recommendations'
import { HeaderActionButton } from '~/components/button/header-action-button'
import { StatusToggle } from '~/components/status-toggle'
import { Table } from '~/components/table'
import { RelativeTime } from '~/components/time/relative-time'
import { queryKeys } from '~/hooks/queries/keys'
import { useDataTable } from '~/hooks/use-data-table'
import { useLayout } from '~/layouts/content'
import {
  RECOMMENDATION_TYPE_OPTIONS,
  type RecommendationModel,
} from '~/models/recommendation'
import { RouteName } from '~/router/name'

const publishedOptions = [
  { label: '全部状态', value: 'all' },
  { label: '已发布', value: 'published' },
  { label: '草稿', value: 'draft' },
] as const

const featuredOptions = [
  { label: '全部陈列', value: 'all' },
  { label: '首页精选', value: 'featured' },
  { label: '普通条目', value: 'normal' },
] as const

const typeLabelMap = new Map(
  RECOMMENDATION_TYPE_OPTIONS.map((item) => [item.value, item.label]),
)

export default defineComponent({
  name: 'ManageRecommendationListView',
  setup() {
    const queryClient = useQueryClient()
    const { setActions, setTitle } = useLayout()
    setTitle('推荐')

    const typeFilter = ref<'all' | RecommendationModel['type']>('all')
    const publishedFilter = ref<'all' | 'published' | 'draft'>('all')
    const featuredFilter = ref<'all' | 'featured' | 'normal'>('all')

    const { data, pager, isLoading, refresh } = useDataTable<RecommendationModel>({
      queryKey: (params) =>
        queryKeys.recommendations.list({
          ...params,
          filters: params.filters,
        }),
      queryFn: (params) =>
        recommendationsApi.getList({
          page: params.page,
          size: params.size,
          type: params.filters?.type,
          isPublished: params.filters?.isPublished,
          isFeatured: params.filters?.isFeatured,
        }),
      filters: () => ({
        type: typeFilter.value,
        isPublished:
          publishedFilter.value === 'all'
            ? undefined
            : publishedFilter.value === 'published',
        isFeatured:
          featuredFilter.value === 'all'
            ? undefined
            : featuredFilter.value === 'featured',
      }),
    })

    const deleteMutation = useMutation({
      mutationFn: recommendationsApi.delete,
      onSuccess: () => {
        toast.success('删除成功')
        queryClient.invalidateQueries({ queryKey: queryKeys.recommendations.all })
      },
    })

    const publishMutation = useMutation({
      mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
        recommendationsApi.patchPublish(id, isPublished),
      onSuccess: () => {
        toast.success('状态已更新')
        queryClient.invalidateQueries({ queryKey: queryKeys.recommendations.all })
      },
    })

    const columns = computed<TableColumns<RecommendationModel>>(() => [
      {
        title: '标题',
        key: 'title',
        width: 280,
        ellipsis: true,
        render: (row) => (
          <div class="min-w-0">
            <RouterLink
              to={{ name: RouteName.EditRecommendation, query: { id: row.id } }}
              class="block truncate text-sm font-medium text-neutral-900 hover:text-blue-600 dark:text-neutral-100 dark:hover:text-blue-400"
            >
              {row.title}
            </RouterLink>
            <div class="mt-1 truncate text-xs text-neutral-500 dark:text-neutral-400">
              {row.sourceName || row.url}
            </div>
          </div>
        ),
      },
      {
        title: '类型',
        key: 'type',
        width: 90,
        render: (row) => typeLabelMap.get(row.type) || row.type,
      },
      {
        title: '标签',
        key: 'tags',
        minWidth: 180,
        render: (row) => (
          <div class="flex flex-wrap gap-1 py-1">
            {row.tags?.length ? (
              row.tags.slice(0, 4).map((tag) => (
                <NTag size="small" bordered={false}>
                  {tag}
                </NTag>
              ))
            ) : (
              <span class="text-xs text-neutral-400">—</span>
            )}
          </div>
        ),
      },
      {
        title: '精选',
        key: 'isFeatured',
        width: 80,
        render: (row) =>
          row.isFeatured ? (
            <NTooltip>
              {{
                trigger: () => (
                  <Sparkles class="h-4 w-4 text-amber-500" />
                ),
                default: () => '首页精选',
              }}
            </NTooltip>
          ) : (
            <span class="text-xs text-neutral-400">—</span>
          ),
      },
      {
        title: '状态',
        key: 'isPublished',
        width: 90,
        render: (row) => (
          <StatusToggle
            isPublished={row.isPublished}
            size="small"
            onToggle={(next) =>
              publishMutation.mutate({ id: row.id, isPublished: next })
            }
          />
        ),
      },
      {
        title: '创建时间',
        key: 'created',
        width: 120,
        render: (row) => <RelativeTime time={row.created} />,
      },
      {
        title: '操作',
        key: 'actions',
        width: 130,
        render: (row) => (
          <NSpace size={4}>
            <a href={row.url} target="_blank" rel="noreferrer">
              <NButton quaternary size="tiny" class="!px-2">
                {{
                  icon: () => (
                    <ExternalLink class="h-3.5 w-3.5 text-neutral-500" />
                  ),
                }}
              </NButton>
            </a>
            <RouterLink
              to={{ name: RouteName.EditRecommendation, query: { id: row.id } }}
            >
              <NButton quaternary size="tiny" class="!px-2">
                {{
                  icon: () => <Pencil class="h-3.5 w-3.5 text-neutral-500" />,
                }}
              </NButton>
            </RouterLink>
            <NButton
              quaternary
              size="tiny"
              class="!px-2"
              onClick={() => deleteMutation.mutate(row.id)}
            >
              {{
                icon: () => <Trash2 class="h-3.5 w-3.5 text-red-500" />,
              }}
            </NButton>
          </NSpace>
        ),
      },
    ])

    setActions(
      <>
        <HeaderActionButton
          to={{ name: RouteName.EditRecommendation }}
          icon={<Plus />}
          name="新增推荐"
          variant="primary"
        />
      </>,
    )

    return () => (
      <>
        <div class="mb-4 flex flex-wrap items-center gap-3">
          <NSelect
            value={typeFilter.value}
            options={[
              { label: '全部类型', value: 'all' },
              ...RECOMMENDATION_TYPE_OPTIONS,
            ]}
            style={{ width: '180px' }}
            onUpdateValue={(value) => {
              typeFilter.value = value
            }}
          />
          <NSelect
            value={publishedFilter.value}
            options={[...publishedOptions]}
            style={{ width: '140px' }}
            onUpdateValue={(value) => {
              publishedFilter.value = value
            }}
          />
          <NSelect
            value={featuredFilter.value}
            options={[...featuredOptions]}
            style={{ width: '140px' }}
            onUpdateValue={(value) => {
              featuredFilter.value = value
            }}
          />
          <NButton quaternary onClick={() => refresh()}>
            <Eye class="mr-1 h-4 w-4" />
            刷新
          </NButton>
        </div>

        <Table
          data={data}
          pager={pager as any}
          columns={columns.value}
          loading={isLoading.value}
          maxWidth={1260}
        />
      </>
    )
  },
})
