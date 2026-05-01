import {
  ExternalLink,
  Eye,
  FileJson2,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-vue-next'
import {
  NButton,
  NCard,
  NInput,
  NModal,
  NPopconfirm,
  NSelect,
  NSpace,
} from 'naive-ui'
import { computed, defineComponent, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { toast } from 'vue-sonner'
import type { MovieModel } from '~/models/movie'
import type { TableColumns } from 'naive-ui/lib/data-table/src/interface'

import { useMutation, useQueryClient } from '@tanstack/vue-query'

import { moviesApi } from '~/api/movies'
import { HeaderActionButton } from '~/components/button/header-action-button'
import { StatusToggle } from '~/components/status-toggle'
import { Table } from '~/components/table'
import { RelativeTime } from '~/components/time/relative-time'
import { WEB_URL } from '~/constants/env'
import { queryKeys } from '~/hooks/queries/keys'
import { useDataTable } from '~/hooks/use-data-table'
import { useLayout } from '~/layouts/content'
import { MOVIE_TYPE_OPTIONS } from '~/models/movie'
import { RouteName } from '~/router/name'

const publishedOptions = [
  { label: '全部状态', value: 'all' },
  { label: '已发布', value: 'published' },
  { label: '草稿', value: 'draft' },
] as const

const sortOptions = [
  { label: '默认顺序', value: 'default' },
  { label: '豆瓣评分', value: 'douban' },
  { label: '我的评分', value: 'personal' },
] as const

const orderOptions = [
  { label: '高到低', value: 'desc' },
  { label: '低到高', value: 'asc' },
] as const

const typeLabelMap = new Map(
  MOVIE_TYPE_OPTIONS.map((item) => [item.value, item.label]),
)

export default defineComponent({
  name: 'ManageMovieListView',
  setup() {
    const queryClient = useQueryClient()
    const { setActions, setTitle } = useLayout()
    setTitle('光影')

    const typeFilter = ref<'all' | MovieModel['type']>('all')
    const publishedFilter = ref<'all' | 'published' | 'draft'>('all')
    const sortFilter = ref<'default' | 'douban' | 'personal'>('default')
    const orderFilter = ref<'asc' | 'desc'>('desc')

    const importModalOpen = ref(false)
    const importPayload = ref('')

    const { data, pager, isLoading, refresh } = useDataTable<MovieModel>({
      queryKey: (params) =>
        queryKeys.movies.list({
          ...params,
          filters: params.filters,
        }),
      queryFn: (params) =>
        moviesApi.getList({
          page: params.page,
          size: params.size,
          type: params.filters?.type,
          isPublished: params.filters?.isPublished,
          sort: params.filters?.sort,
          order: params.filters?.order,
        }),
      filters: () => ({
        type: typeFilter.value,
        isPublished:
          publishedFilter.value === 'all'
            ? undefined
            : publishedFilter.value === 'published',
        sort: sortFilter.value === 'default' ? undefined : sortFilter.value,
        order: orderFilter.value,
      }),
    })

    const deleteMutation = useMutation({
      mutationFn: moviesApi.delete,
      onSuccess: () => {
        toast.success('删除成功')
        queryClient.invalidateQueries({ queryKey: queryKeys.movies.all })
      },
    })

    const publishMutation = useMutation({
      mutationFn: ({ id, isPublished }: { id: string; isPublished: boolean }) =>
        moviesApi.patchPublish(id, isPublished),
      onSuccess: () => {
        toast.success('状态已更新')
        queryClient.invalidateQueries({ queryKey: queryKeys.movies.all })
      },
    })

    const importMutation = useMutation({
      mutationFn: moviesApi.import,
      onSuccess: (result) => {
        toast.success(
          `导入完成，新增 ${result.inserted} 条，更新 ${result.updated} 条`,
        )
        importPayload.value = ''
        importModalOpen.value = false
        queryClient.invalidateQueries({ queryKey: queryKeys.movies.all })
      },
    })

    const columns = computed<TableColumns<MovieModel>>(() => [
      {
        title: '标题',
        key: 'title',
        width: 260,
        ellipsis: true,
        render: (row) => (
          <div class="min-w-0">
            <RouterLink
              to={{ name: RouteName.EditMovie, query: { id: row.id } }}
              class="block truncate text-sm font-medium text-neutral-900 hover:text-blue-600 dark:text-neutral-100 dark:hover:text-blue-400"
            >
              {row.title}
            </RouterLink>
            <div class="mt-1 truncate text-xs text-neutral-500 dark:text-neutral-400">
              {row.originalTitle || row.href}
            </div>
          </div>
        ),
      },
      {
        title: '类型',
        key: 'type',
        width: 110,
        render: (row) =>
          (row.type ? typeLabelMap.get(row.type) : null) || '未分类',
      },
      {
        title: '年份',
        key: 'year',
        width: 80,
        render: (row) => row.year || '—',
      },
      {
        title: '类别',
        key: 'genres',
        minWidth: 180,
        render: (row) => (
          <div class="flex flex-wrap gap-1 py-1">
            {row.genres?.length ? (
              row.genres.map((genre) => (
                <span class="rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                  {genre}
                </span>
              ))
            ) : (
              <span class="text-xs text-neutral-400">—</span>
            )}
          </div>
        ),
      },
      {
        title: '评分',
        key: 'ratings',
        width: 120,
        render: (row) => (
          <div class="space-y-1 py-1 text-xs">
            <div class="text-neutral-700 dark:text-neutral-300">
              豆瓣{' '}
              {typeof row.doubanRating === 'number'
                ? row.doubanRating.toFixed(1)
                : '—'}
            </div>
            <div class="text-neutral-500 dark:text-neutral-400">
              自评{' '}
              {typeof row.personalRating === 'number'
                ? `${row.personalRating}/5`
                : '—'}
            </div>
          </div>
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
            <a
              href={row.href || `${WEB_URL}/movies`}
              target="_blank"
              rel="noreferrer"
            >
              <NButton quaternary size="tiny" class="!px-2">
                {{
                  icon: () => (
                    <ExternalLink class="h-3.5 w-3.5 text-neutral-500" />
                  ),
                }}
              </NButton>
            </a>
            <RouterLink
              to={{ name: RouteName.EditMovie, query: { id: row.id } }}
            >
              <NButton quaternary size="tiny" class="!px-2">
                {{
                  icon: () => <Pencil class="h-3.5 w-3.5 text-neutral-500" />,
                }}
              </NButton>
            </RouterLink>
            <NPopconfirm
              positiveText="取消"
              negativeText="删除"
              onNegativeClick={() => deleteMutation.mutate(row.id)}
            >
              {{
                trigger: () => (
                  <NButton quaternary size="tiny" class="!px-2">
                    {{
                      icon: () => <Trash2 class="h-3.5 w-3.5 text-red-500" />,
                    }}
                  </NButton>
                ),
                default: () => <span>确定删除「{row.title}」？</span>,
              }}
            </NPopconfirm>
          </NSpace>
        ),
      },
    ])

    const handleImport = () => {
      try {
        const parsed = JSON.parse(importPayload.value)
        if (!Array.isArray(parsed)) {
          toast.error('请粘贴 JSON 数组')
          return
        }
        importMutation.mutate(parsed)
      } catch {
        toast.error('JSON 解析失败')
      }
    }

    setActions(
      <>
        <HeaderActionButton
          icon={<FileJson2 />}
          name="导入 JSON"
          onClick={() => {
            importModalOpen.value = true
          }}
        />
        <HeaderActionButton
          to={{ name: RouteName.EditMovie }}
          icon={<Plus />}
          name="新增作品"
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
              ...MOVIE_TYPE_OPTIONS,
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
            value={sortFilter.value}
            options={[...sortOptions]}
            style={{ width: '140px' }}
            onUpdateValue={(value) => {
              sortFilter.value = value
            }}
          />
          <NSelect
            value={orderFilter.value}
            options={[...orderOptions]}
            style={{ width: '120px' }}
            disabled={sortFilter.value === 'default'}
            onUpdateValue={(value) => {
              orderFilter.value = value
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

        <NModal
          show={importModalOpen.value}
          onUpdateShow={(value) => {
            importModalOpen.value = value
          }}
        >
          <NCard
            title="导入电影 JSON"
            bordered={false}
            size="small"
            style={{ width: '720px', maxWidth: 'calc(100vw - 24px)' }}
          >
            <div class="space-y-3">
              <p class="text-sm text-neutral-500 dark:text-neutral-400">
                粘贴数组形式的 JSON，字段按当前 `movies` API 结构解析。
              </p>
              <NInput
                type="textarea"
                rows={14}
                value={importPayload.value}
                placeholder='[{"title":"...","href":"https://..."}]'
                onUpdateValue={(value) => {
                  importPayload.value = value
                }}
              />
              <div class="flex justify-end gap-2">
                <NButton
                  onClick={() => {
                    importModalOpen.value = false
                  }}
                >
                  取消
                </NButton>
                <NButton
                  type="primary"
                  loading={importMutation.isPending.value}
                  onClick={handleImport}
                >
                  开始导入
                </NButton>
              </div>
            </div>
          </NCard>
        </NModal>
      </>
    )
  },
})
