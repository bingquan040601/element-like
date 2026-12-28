<template>
  <div
    class="el-like-table"
    :class="[
      `el-like-table--${props.size}`,
      `el-like-table--page-${props.pagePosition}`,
      {
        'is-border-wrapper': borderOptions.wrapper,
        'is-border-header-cell': borderOptions.headerCell,
        'is-border-body-cell': borderOptions.bodyCell,
        'is-border-cell': borderOptions.cell,
        'is-hoverable': props.hover,
        'is-striped': props.stripe,
        'is-loading': Boolean(props.loading),
        'is-scroll-x': Boolean(props.scroll?.x),
        'is-scroll-y': Boolean(props.scroll?.y),
      },
    ]"
    :aria-busy="Boolean(props.loading)"
  >
    <div v-if="showPagination && isTopPagination" class="el-like-table__pagination-wrapper">
      <slot name="pagination" :current="currentPage" :page-size="pageSize" :total="paginationTotal">
        <TablePagination
          :config="paginationConfig"
          :current="currentPage"
          :page-size="pageSize"
          :total="paginationTotal"
          :size="props.size"
          @change="handlePaginationChange"
        />
      </slot>
    </div>

    <div ref="bodyRef" class="el-like-table__scroll-container" :style="scrollContainerStyle">
      <table class="el-like-table__table" :style="tableStyle">
        <colgroup>
          <col
            v-for="column in bodyColumns"
            :key="column.key"
            :style="{ width: toCssSize(column.width) }"
          />
        </colgroup>

        <thead v-if="props.showHeader" class="el-like-table__header">
          <tr
            v-for="(headerRow, rowIndex) in columnModel.headerRows"
            :key="rowIndex"
            v-bind="getHeaderRowProps(rowIndex)"
          >
            <th
              v-for="operation in rowIndex === 0 ? operationColumns : []"
              :key="operation.key"
              :rowspan="columnModel.depth"
              :class="getFixedClass(operation.bodyIndex)"
              :style="getFixedStyle(operation.bodyIndex, true)"
              :scope="operation.kind === 'selection' ? 'col' : undefined"
            >
              <div class="el-like-table__header-cell is-operation">
                <input
                  v-if="operation.kind === 'selection' && showCheckAll"
                  type="checkbox"
                  :checked="allPageSelected"
                  :indeterminate.prop="somePageSelected && !allPageSelected"
                  :disabled="selectablePageRows.length === 0"
                  aria-label="选择当前页全部行"
                  @change="toggleSelectAll"
                />
                <template v-else>{{ operation.title }}</template>
              </div>
            </th>

            <th
              v-for="cell in headerRow"
              :key="cell.key"
              :rowspan="cell.rowSpan"
              :colspan="cell.colSpan"
              :class="[
                cell.column.className,
                getFixedClass(getHeaderBodyIndex(cell)),
                { 'is-sortable': isSortable(cell) },
              ]"
              :style="getHeaderCellStyle(cell)"
              :aria-sort="getAriaSort(cell)"
              v-bind="getHeaderCellProps(cell)"
            >
              <div class="el-like-table__header-cell" :class="`is-${cell.column.align ?? 'left'}`">
                <button
                  v-if="isSortable(cell)"
                  class="el-like-table__sort-button"
                  type="button"
                  :title="getSortTooltip(cell)"
                  @click="handleSort(cell)"
                >
                  <RenderContent :content="getHeaderContent(cell)" />
                  <span class="el-like-table__sort-icons" aria-hidden="true">
                    <span
                      class="el-like-table__sort-icon is-ascending"
                      :class="{ 'is-active': getSortDirection(cell) === 'ascend' }"
                      >▲</span
                    >
                    <span
                      class="el-like-table__sort-icon is-descending"
                      :class="{ 'is-active': getSortDirection(cell) === 'descend' }"
                      >▼</span
                    >
                  </span>
                </button>
                <RenderContent v-else :content="getHeaderContent(cell)" />

                <TableFilter
                  v-if="cell.leafIndex !== undefined && cell.column.filters?.length"
                  :options="cell.column.filters"
                  :selected-values="getFilterValues(getLeafColumn(cell.leafIndex))"
                  :multiple="cell.column.filterMultiple ?? true"
                  :visible="openFilterKey === cell.key"
                  :active="getFilterValues(getLeafColumn(cell.leafIndex)).length > 0"
                  @update:visible="setFilterVisible(cell.key, $event)"
                  @confirm="handleFilterConfirm(getLeafColumn(cell.leafIndex), $event)"
                />
              </div>
            </th>
          </tr>
        </thead>

        <tbody class="el-like-table__body">
          <template v-for="row in visibleRows" :key="row.key">
            <tr
              class="el-like-table__row"
              :class="[
                props.rowClassName?.(row.record, row.index),
                {
                  'is-selected': selectedKeys.has(row.key),
                  'is-expanded': expandedKeys.has(row.key),
                  'is-tree-row': row.level > 0,
                },
              ]"
              :data-row-key="row.key"
              :aria-expanded="canExpandRow(row) ? expandedKeys.has(row.key) : undefined"
              v-bind="getRowProps(row)"
              @click="handleRowClick(row, $event)"
            >
              <td
                v-for="bodyColumn in bodyColumns"
                :key="bodyColumn.key"
                :class="[
                  getBodyColumnClass(bodyColumn),
                  getFixedClass(bodyColumn.bodyIndex),
                  { 'is-ellipsis': bodyColumn.column?.column.ellipsis },
                ]"
                :style="getBodyCellStyle(bodyColumn)"
                :colspan="bodyColumn.column?.column.colSpan ?? 1"
                :rowspan="bodyColumn.column?.column.rowSpan ?? 1"
                v-bind="getCellProps(bodyColumn, row)"
              >
                <template v-if="bodyColumn.kind === 'selection'">
                  <RenderContent
                    v-if="props.rowSelection?.renderCell"
                    :content="getSelectionContent(row)"
                  />
                  <input
                    v-else
                    :type="props.rowSelection?.type ?? 'checkbox'"
                    :checked="selectedKeys.has(row.key)"
                    :disabled="props.rowSelection?.checkboxProps?.(row.record).disabled"
                    :name="props.rowSelection?.checkboxProps?.(row.record).name"
                    :aria-label="getSelectionAriaLabel(row)"
                    @change="handleSelectionInput(row, $event)"
                  />
                </template>
                <button
                  v-else-if="bodyColumn.kind === 'expand' && canExpandDetail(row)"
                  class="el-like-table__expand-button"
                  :class="{ 'is-expanded': expandedKeys.has(row.key) }"
                  type="button"
                  :aria-label="expandedKeys.has(row.key) ? '收起行' : '展开行'"
                  @click.stop="toggleRowExpansion(row.record)"
                >
                  <RenderContent
                    v-if="props.expandProps?.icon"
                    :content="
                      props.expandProps.icon({
                        expanded: expandedKeys.has(row.key),
                        record: row.record,
                      })
                    "
                  />
                  <span v-else aria-hidden="true">›</span>
                </button>
                <div
                  v-else-if="bodyColumn.kind === 'data' && bodyColumn.column"
                  class="el-like-table__cell-content"
                  :class="{ 'is-tree-toggle-cell': bodyColumn.column.leafIndex === 0 }"
                >
                  <div
                    v-if="bodyColumn.column.leafIndex === 0 && row.level > 0"
                    class="el-like-table__tree-indent"
                    :style="{ width: `${row.level * props.indentSize}px` }"
                    aria-hidden="true"
                  ></div>
                  <button
                    v-if="bodyColumn.column.leafIndex === 0 && canExpandTree(row)"
                    class="el-like-table__tree-toggle"
                    :class="{ 'is-expanded': expandedKeys.has(row.key) }"
                    type="button"
                    :aria-label="expandedKeys.has(row.key) ? '收起子行' : '展开子行'"
                    @click.stop="toggleRowExpansion(row.record)"
                  >
                    <span aria-hidden="true">›</span>
                  </button>
                  <span
                    v-else-if="bodyColumn.column.leafIndex === 0 && hasTreeData"
                    class="el-like-table__tree-placeholder"
                    aria-hidden="true"
                  ></span>
                  <RenderContent :content="getCellContent(bodyColumn.column, row)" />
                </div>
              </td>
            </tr>
            <tr
              v-if="hasCustomExpansion && expandedKeys.has(row.key) && canExpandDetail(row)"
              :key="`${row.key}-detail`"
              class="el-like-table__expanded-row"
            >
              <td :colspan="Math.max(1, bodyColumns.length)">
                <div class="el-like-table__expanded-content">
                  <RenderContent :content="getExpandedContent(row)" />
                </div>
              </td>
            </tr>
          </template>

          <tr v-if="visibleRows.length === 0" class="el-like-table__empty-row">
            <td :colspan="Math.max(1, bodyColumns.length)">
              <div class="el-like-table__empty">
                <slot name="empty">
                  <RenderContent :content="props.noDataElement" />
                </slot>
              </div>
            </td>
          </tr>
        </tbody>

        <tfoot v-if="$slots.summary || props.summary" class="el-like-table__summary">
          <tr>
            <td :colspan="Math.max(1, bodyColumns.length)">
              <slot name="summary" :data="processedData">
                <RenderContent :content="props.summary?.(processedData)" />
              </slot>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>

    <div v-if="$slots.footer || props.footer" class="el-like-table__footer">
      <slot name="footer" :data="currentPageData">
        <RenderContent :content="props.footer?.(currentPageData)" />
      </slot>
    </div>

    <div v-if="showPagination && !isTopPagination" class="el-like-table__pagination-wrapper">
      <slot name="pagination" :current="currentPage" :page-size="pageSize" :total="paginationTotal">
        <TablePagination
          :config="paginationConfig"
          :current="currentPage"
          :page-size="pageSize"
          :total="paginationTotal"
          :size="props.size"
          @change="handlePaginationChange"
        />
      </slot>
    </div>

    <div v-if="props.loading" class="el-like-table__loading" role="status" aria-live="polite">
      <slot name="loading">
        <span class="el-like-table__loading-spinner" aria-hidden="true"></span>
        <span>{{ loadingText }}</span>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T extends object = TableData">
import type { CSSProperties, PropType, VNodeChild } from 'vue'
import { computed, defineComponent, h, ref, toRaw, useSlots, watch } from 'vue'
import TableFilter from './TableFilter.vue'
import TablePagination from './TablePagination.vue'
import type {
  TableChangeAction,
  TableCellCallbackProps,
  TableData,
  TableExpose,
  TableFilterValue,
  TableFilters,
  TableKey,
  TablePagination as TablePaginationConfig,
  TablePaginationState,
  TableProps,
  TableSortDirection,
  TableSorterFn,
  TableSorterInfo,
} from './props'
import { getPath } from '@/utils'
import type { TableHeaderCell, TableNormalizedColumn } from './utils'
import { buildColumnModel, compareValues, getChildren, toCssSize, toPositiveInteger } from './utils'

defineOptions({ name: 'ElLike-Table' })

const props = withDefaults(defineProps<TableProps<T>>(), {
  columns: () => [],
  data: () => [],
  rowKey: 'key',
  border: true,
  hover: true,
  showHeader: true,
  showSorterTooltip: true,
  size: 'default',
  pagination: false,
  pagePosition: 'br',
  noDataElement: '暂无数据',
  placeholder: '',
  childrenColumnName: 'children',
  indentSize: 15,
})

const emit = defineEmits<{
  change: [
    pagination: TablePaginationState,
    sorter: TableSorterInfo<T> | TableSorterInfo<T>[],
    filters: TableFilters,
    extra: { currentData: T[]; currentAllData: T[]; action: TableChangeAction },
  ]
  'sort-change': [sorters: TableSorterInfo<T>[]]
  'filter-change': [filters: TableFilters]
  'page-change': [current: number, pageSize: number]
  'page-size-change': [pageSize: number, current: number]
  'selection-change': [selectedRowKeys: TableKey[], selectedRows: T[]]
  'update:selectedRowKeys': [selectedRowKeys: TableKey[]]
  select: [selected: boolean, record: T, selectedRows: T[]]
  'select-all': [selected: boolean, selectedRows: T[]]
  expand: [record: T, expanded: boolean]
  'expanded-rows-change': [expandedRowKeys: TableKey[]]
  'update:expandedRowKeys': [expandedRowKeys: TableKey[]]
  'row-click': [record: T, index: number, event: MouseEvent]
}>()

const slots = useSlots()

const RenderContent = defineComponent({
  name: 'ElLikeTableRenderContent',
  props: {
    content: {
      type: [String, Number, Boolean, Array, Object, Function] as PropType<VNodeChild>,
      default: null,
    },
  },
  setup(contentProps) {
    return () => contentProps.content
  },
})

interface TreeNode {
  record: T
  key: TableKey
  children: TreeNode[]
  parentKey?: TableKey
  sourceIndex: number
}

interface VisibleRow {
  record: T
  key: TableKey
  level: number
  index: number
  node: TreeNode
}

type OperationKind = 'selection' | 'expand'
interface BodyColumn {
  kind: OperationKind | 'data'
  key: string
  bodyIndex: number
  width?: number | string
  fixed?: 'left' | 'right'
  title?: string
  column?: TableNormalizedColumn<T>
}

const bodyRef = ref<HTMLElement>()

const getRecordKey = (record: T, fallback: TableKey): TableKey => {
  const value =
    typeof props.rowKey === 'function' ? props.rowKey(record) : getPath(record, props.rowKey)
  return typeof value === 'string' || typeof value === 'number' ? value : fallback
}

const buildTree = (records: T[], parentPath = '', parentKey?: TableKey): TreeNode[] =>
  records.map((record, index) => {
    const path = `${parentPath}${index}`
    const key = getRecordKey(record, path)
    return {
      record,
      key,
      parentKey,
      sourceIndex: index,
      children: buildTree(getChildren(record, props.childrenColumnName), `${path}.`, key),
    }
  })

const sourceTree = computed(() => buildTree(props.data))
const flattenTree = (nodes: TreeNode[]): TreeNode[] =>
  nodes.flatMap((node) => [node, ...flattenTree(node.children)])
const allNodes = computed(() => flattenTree(sourceTree.value))
const nodeMap = computed(() => new Map(allNodes.value.map((node) => [node.key, node])))
const hasTreeData = computed(() => allNodes.value.some((node) => node.children.length > 0))
const hasCustomExpansion = computed(() => Boolean(props.expandedRowRender || slots.expandedRow))

const columnModel = computed(() => buildColumnModel(props.columns))
const operationColumns = computed<BodyColumn[]>(() => {
  const result: BodyColumn[] = []
  if (props.rowSelection) {
    result.push({
      kind: 'selection',
      key: '__table_selection__',
      bodyIndex: result.length,
      width: props.rowSelection.columnWidth ?? 48,
      fixed: props.rowSelection.fixed ? 'left' : undefined,
      title: props.rowSelection.columnTitle,
    })
  }
  if (hasCustomExpansion.value) {
    result.push({
      kind: 'expand',
      key: '__table_expand__',
      bodyIndex: result.length,
      width: props.expandProps?.width ?? 48,
      title: props.expandProps?.columnTitle,
    })
  }
  return result
})
const bodyColumns = computed<BodyColumn[]>(() => [
  ...operationColumns.value,
  ...columnModel.value.leafColumns.map((column, index) => ({
    kind: 'data' as const,
    key: column.key,
    bodyIndex: operationColumns.value.length + index,
    width: column.column.width,
    fixed: column.column.fixed,
    column,
  })),
])
const getLeafColumn = (index: number) => columnModel.value.leafColumns[index]!

const borderOptions = computed(() => {
  if (typeof props.border === 'boolean') {
    return {
      wrapper: props.border,
      headerCell: props.border,
      bodyCell: props.border,
      cell: props.borderCell,
    }
  }
  return {
    wrapper: props.border.wrapper ?? true,
    headerCell: props.border.headerCell ?? true,
    bodyCell: props.border.bodyCell ?? true,
    cell: props.borderCell || (props.border.cell ?? false),
  }
})
const loadingText = computed(() =>
  typeof props.loading === 'object' ? (props.loading.text ?? '加载中…') : '加载中…',
)
const tableStyle = computed<CSSProperties>(() => ({
  width: '100%',
  minWidth: props.scroll?.x === true ? '100%' : toCssSize(props.scroll?.x),
  tableLayout:
    props.tableLayoutFixed ||
    props.scroll?.x ||
    columnModel.value.leafColumns.some((item) => item.column.ellipsis)
      ? 'fixed'
      : 'auto',
}))
const scrollContainerStyle = computed<CSSProperties>(() => ({
  maxHeight: toCssSize(props.scroll?.y),
  overflow: props.scroll?.x || props.scroll?.y ? 'auto' : undefined,
}))

const getNumericColumnWidth = (column: BodyColumn) => {
  if (typeof column.width === 'number') return column.width
  if (typeof column.width === 'string' && /^\d+(\.\d+)?px$/.test(column.width)) {
    return Number.parseFloat(column.width)
  }
  return column.kind === 'data' ? 120 : 48
}
const getFixedStyle = (bodyIndex: number, header = false): CSSProperties => {
  const column = bodyColumns.value[bodyIndex]
  if (!column?.fixed) return {}
  if (column.fixed === 'left') {
    const left = bodyColumns.value
      .slice(0, bodyIndex)
      .reduce((total, item) => total + getNumericColumnWidth(item), 0)
    return { position: 'sticky', left: `${left}px`, zIndex: header ? 6 : 2 }
  }
  const right = bodyColumns.value
    .slice(bodyIndex + 1)
    .reduce((total, item) => total + getNumericColumnWidth(item), 0)
  return { position: 'sticky', right: `${right}px`, zIndex: header ? 6 : 2 }
}
const getFixedClass = (bodyIndex: number) => {
  const column = bodyColumns.value[bodyIndex]
  return {
    'is-fixed-left': column?.fixed === 'left',
    'is-fixed-right': column?.fixed === 'right',
    'is-fixed-left-last':
      column?.fixed === 'left' && bodyColumns.value[bodyIndex + 1]?.fixed !== 'left',
    'is-fixed-right-first':
      column?.fixed === 'right' && bodyColumns.value[bodyIndex - 1]?.fixed !== 'right',
  }
}
const getHeaderBodyIndex = (cell: TableHeaderCell<T>) =>
  operationColumns.value.length + cell.startLeafIndex
const getHeaderCellStyle = (cell: TableHeaderCell<T>): CSSProperties => {
  const fixedIndex =
    bodyColumns.value[getHeaderBodyIndex(cell)]?.fixed === 'right'
      ? operationColumns.value.length + cell.endLeafIndex
      : getHeaderBodyIndex(cell)
  return {
    ...cell.column.headerCellStyle,
    textAlign: cell.column.align,
    ...getFixedStyle(fixedIndex, true),
  }
}
const getBodyCellStyle = (column: BodyColumn): CSSProperties => ({
  ...column.column?.column.cellStyle,
  ...column.column?.column.bodyCellStyle,
  textAlign: column.column?.column.align,
  ...getFixedStyle(column.bodyIndex),
  ...(column.column?.column.ellipsis ? { maxWidth: 0 } : {}),
})
const getBodyColumnClass = (column: BodyColumn) => [
  column.column?.column.className,
  `is-${column.kind}`,
  { [`is-${column.column?.column.align ?? 'left'}`]: column.kind === 'data' },
]

const initialSortDirections: Record<string, TableSortDirection> = {}
columnModel.value.leafColumns.forEach(({ key, column }) => {
  if (column.defaultSortOrder && column.sorter) initialSortDirections[key] = column.defaultSortOrder
})
const innerSortDirections = ref<Record<string, TableSortDirection>>({ ...initialSortDirections })
const getSorterFunction = ({ column }: TableNormalizedColumn<T>): TableSorterFn<T> | undefined => {
  if (column.sorter === true || !column.sorter) return undefined
  if (typeof column.sorter === 'function') return column.sorter
  if (typeof column.sorter === 'object' && column.sorter.compare) return column.sorter.compare
  if (column.dataIndex) {
    const dataIndex = column.dataIndex
    return (a, b) => compareValues(getPath(a, dataIndex), getPath(b, dataIndex))
  }
  return undefined
}
const createSorterInfo = (
  normalized: TableNormalizedColumn<T>,
  direction: TableSortDirection,
): TableSorterInfo<T> => ({
  direction,
  field: normalized.field ?? normalized.key,
  sorterFn: getSorterFunction(normalized),
  priority:
    typeof normalized.column.sorter === 'object' ? normalized.column.sorter.multiple : undefined,
})
const activeSorters = computed<TableSorterInfo<T>[]>(() =>
  columnModel.value.leafColumns.flatMap((normalized) => {
    const direction = normalized.column.sortOrder ?? innerSortDirections.value[normalized.key]
    return direction && normalized.column.sorter ? [createSorterInfo(normalized, direction)] : []
  }),
)
const initialFilters: TableFilters = {}
columnModel.value.leafColumns.forEach(({ key, column }) => {
  if (column.defaultFilters?.length) initialFilters[key] = [...column.defaultFilters]
})
const innerFilters = ref<TableFilters>({ ...initialFilters })
const activeFilters = computed<TableFilters>(() => {
  const result: TableFilters = {}
  columnModel.value.leafColumns.forEach(({ key, column }) => {
    const values = column.filteredValue ?? innerFilters.value[key]
    if (values?.length) result[key] = [...values]
  })
  return result
})
const getFilterValues = (normalized: TableNormalizedColumn<T>) =>
  activeFilters.value[normalized.key] ?? []
const openFilterKey = ref<string>()

const matchesFilters = (record: T, filters: TableFilters) =>
  Object.entries(filters).every(([key, values]) => {
    if (!values.length) return true
    const normalized = columnModel.value.leafColumns.find((column) => column.key === key)
    if (!normalized) return true
    if (normalized.column.onFilter) {
      const onFilter = normalized.column.onFilter
      return values.some((value) => onFilter(value, record))
    }
    const cellValue = getPath(record, normalized.column.dataIndex)
    return values.some((value) => String(value) === String(cellValue))
  })

const processTree = (
  input: TreeNode[],
  sorters: TableSorterInfo<T>[],
  filters: TableFilters,
): TreeNode[] => {
  let result = input
  if (Object.values(filters).some((values) => values.length)) {
    const filterNodes = (nodes: TreeNode[]): TreeNode[] =>
      nodes.flatMap((node) => {
        const children = filterNodes(node.children)
        return matchesFilters(node.record, filters) || children.length
          ? [{ ...node, children }]
          : []
      })
    result = filterNodes(result)
  }

  const localSorters = sorters
    .filter((sorter) => sorter.direction && sorter.sorterFn)
    .sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0))
  if (localSorters.length) {
    const compareRecords = (a: T, b: T) => {
      for (const sorter of localSorters) {
        const result = sorter.sorterFn?.(a, b) ?? 0
        if (result !== 0) return sorter.direction === 'descend' ? -result : result
      }
      return 0
    }
    const sortNodes = (nodes: TreeNode[]): TreeNode[] =>
      [...nodes]
        .map((node) => ({ ...node, children: sortNodes(node.children) }))
        .sort((a, b) => compareRecords(a.record, b.record))
    result = sortNodes(result)
  }
  return result
}

const processedTree = computed(() =>
  processTree(sourceTree.value, activeSorters.value, activeFilters.value),
)
const processedData = computed(() => processedTree.value.map((node) => node.record))
const paginationConfig = computed<TablePaginationConfig>(() =>
  typeof props.pagination === 'object' ? props.pagination : {},
)
const innerCurrent = ref(
  toPositiveInteger(paginationConfig.value.current ?? paginationConfig.value.defaultCurrent, 1),
)
const innerPageSize = ref(
  toPositiveInteger(paginationConfig.value.pageSize ?? paginationConfig.value.defaultPageSize, 10),
)
const pageSize = computed(() =>
  toPositiveInteger(paginationConfig.value.pageSize ?? innerPageSize.value, 10),
)
const paginationTotal = computed(() => {
  const total = paginationConfig.value.total ?? processedTree.value.length
  return Number.isFinite(total) ? Math.max(0, Math.trunc(total)) : 0
})
const pageCount = computed(() => Math.max(1, Math.ceil(paginationTotal.value / pageSize.value)))
const currentPage = computed(() =>
  Math.min(
    pageCount.value,
    Math.max(1, toPositiveInteger(paginationConfig.value.current ?? innerCurrent.value, 1)),
  ),
)
const paginationEnabled = computed(() => props.pagination !== false)
const showPagination = computed(
  () =>
    paginationEnabled.value &&
    paginationTotal.value > 0 &&
    !(paginationConfig.value.hideOnSinglePage && pageCount.value <= 1),
)
const isTopPagination = computed(() => ['tr', 'tl', 'topCenter'].includes(props.pagePosition))
const getPagedTree = (nodes: TreeNode[], current: number, size: number) => {
  if (!paginationEnabled.value || nodes.length <= size) return nodes
  return nodes.slice((current - 1) * size, current * size)
}
const pagedTree = computed(() =>
  getPagedTree(processedTree.value, currentPage.value, pageSize.value),
)
const currentPageData = computed(() => pagedTree.value.map((node) => node.record))
const currentPageRows = computed(() => flattenTree(pagedTree.value))

watch(pageCount, (count) => {
  if (innerCurrent.value > count) innerCurrent.value = 1
})

const collectAllKeys = () => allNodes.value.map((node) => node.key)
const innerExpandedKeys = ref<TableKey[]>(
  props.defaultExpandedRowKeys
    ? [...props.defaultExpandedRowKeys]
    : props.defaultExpandAllRows
      ? collectAllKeys()
      : [],
)
const activeExpandedKeys = computed(() => props.expandedRowKeys ?? innerExpandedKeys.value)
const expandedKeys = computed(() => new Set(activeExpandedKeys.value))
const visibleRows = computed<VisibleRow[]>(() => {
  const rows: VisibleRow[] = []
  const visit = (nodes: TreeNode[], level: number) => {
    for (const node of nodes) {
      rows.push({ record: node.record, key: node.key, level, index: rows.length, node })
      if (expandedKeys.value.has(node.key)) visit(node.children, level + 1)
    }
  }
  visit(pagedTree.value, 0)
  return rows
})

const innerSelectedKeys = ref<TableKey[]>([...(props.rowSelection?.selectedRowKeys ?? [])])
const activeSelectedKeys = computed(
  () => props.rowSelection?.selectedRowKeys ?? innerSelectedKeys.value,
)
const selectedKeys = computed(() => new Set(activeSelectedKeys.value))
const isSelectionDisabled = (record: T) =>
  props.rowSelection?.checkboxProps?.(record).disabled ?? false
const selectablePageRows = computed(() =>
  currentPageRows.value.filter((node) => !isSelectionDisabled(node.record)),
)
const allPageSelected = computed(
  () =>
    selectablePageRows.value.length > 0 &&
    selectablePageRows.value.every((node) => selectedKeys.value.has(node.key)),
)
const somePageSelected = computed(() =>
  selectablePageRows.value.some((node) => selectedKeys.value.has(node.key)),
)
const showCheckAll = computed(
  () =>
    (props.rowSelection?.type ?? 'checkbox') === 'checkbox' &&
    (props.rowSelection?.checkAll ?? true),
)
const getSelectionRows = (keys = activeSelectedKeys.value) =>
  keys.flatMap((key) => {
    const record = nodeMap.value.get(key)?.record
    return record ? [record] : []
  })
const setSelectedKeys = (keys: TableKey[]) => {
  const nextKeys = [...new Set(keys)]
  if (props.rowSelection?.selectedRowKeys === undefined) innerSelectedKeys.value = nextKeys
  const rows = getSelectionRows(nextKeys)
  emit('update:selectedRowKeys', nextKeys)
  emit('selection-change', nextKeys, rows)
  return rows
}

const applySelectionLinkage = (keys: Set<TableKey>, node: TreeNode, selected: boolean) => {
  const updateDescendants = (current: TreeNode) => {
    if (!selected || !isSelectionDisabled(current.record)) {
      if (selected) keys.add(current.key)
      else keys.delete(current.key)
    }
    current.children.forEach(updateDescendants)
  }
  updateDescendants(node)

  let parentKey = node.parentKey
  while (parentKey !== undefined) {
    const parent = nodeMap.value.get(parentKey)
    if (!parent) break
    const selectableChildren = parent.children.filter((child) => !isSelectionDisabled(child.record))
    if (selected && selectableChildren.every((child) => keys.has(child.key))) keys.add(parent.key)
    else keys.delete(parent.key)
    parentKey = parent.parentKey
  }
}

const findNodeByRecord = (record: T) => {
  const rawRecord = toRaw(record)
  return allNodes.value.find((item) => toRaw(item.record) === rawRecord)
}

const toggleRowSelection = (record: T, selected?: boolean) => {
  const node = findNodeByRecord(record)
  if (!node || isSelectionDisabled(record)) return
  const type = props.rowSelection?.type ?? 'checkbox'
  const nextSelected = type === 'radio' ? true : (selected ?? !selectedKeys.value.has(node.key))
  if (type === 'radio' && selectedKeys.value.has(node.key)) return
  const nextKeys = type === 'radio' ? new Set<TableKey>() : new Set(selectedKeys.value)
  if (props.rowSelection?.checkStrictly === false)
    applySelectionLinkage(nextKeys, node, nextSelected)
  else if (nextSelected) nextKeys.add(node.key)
  else nextKeys.delete(node.key)
  const rows = setSelectedKeys([...nextKeys])
  emit('select', nextSelected, record, rows)
}

const toggleSelectAll = () => {
  const selected = !allPageSelected.value
  const nextKeys = new Set(selectedKeys.value)
  for (const node of currentPageRows.value) {
    if (props.rowSelection?.checkStrictly === false) applySelectionLinkage(nextKeys, node, selected)
    else if (selected && !isSelectionDisabled(node.record)) nextKeys.add(node.key)
    else if (!selected) nextKeys.delete(node.key)
  }
  const rows = setSelectedKeys([...nextKeys])
  emit('select-all', selected, rows)
}

watch(allNodes, (nodes) => {
  if (props.rowSelection?.preserveSelectedRowKeys || props.rowSelection?.selectedRowKeys) return
  const validKeys = new Set(nodes.map((node) => node.key))
  innerSelectedKeys.value = innerSelectedKeys.value.filter((key) => validKeys.has(key))
})

const getSelectionAriaLabel = (row: VisibleRow) => {
  const checked = selectedKeys.value.has(row.key)
  return (
    props.rowSelection?.checkboxProps?.(row.record).ariaLabel ??
    `${checked ? '取消选择' : '选择'}第 ${row.index + 1} 行`
  )
}
const handleSelectionInput = (row: VisibleRow, event: Event) => {
  const previousChecked = selectedKeys.value.has(row.key)
  toggleRowSelection(row.record)
  if (props.rowSelection?.selectedRowKeys !== undefined) {
    const input = event.target as HTMLInputElement
    input.checked = previousChecked
  }
}
const getSelectionContent = (row: VisibleRow): VNodeChild => {
  const type = props.rowSelection?.type ?? 'checkbox'
  const checkboxProps = props.rowSelection?.checkboxProps?.(row.record)
  const checked = selectedKeys.value.has(row.key)
  const originNode = h('input', {
    key: checked ? 'checked' : 'unchecked',
    type,
    checked,
    disabled: checkboxProps?.disabled,
    name: checkboxProps?.name,
    'aria-label': getSelectionAriaLabel(row),
    onChange: (event: Event) => handleSelectionInput(row, event),
  })
  return props.rowSelection?.renderCell?.(originNode, checked, row.record) ?? originNode
}

const canExpandTree = (row: VisibleRow) => {
  if (props.expandProps?.rowExpandable && !props.expandProps.rowExpandable(row.record)) return false
  const minimum = props.expandProps?.strictTreeData === false ? 1 : 2
  return row.node.children.length >= minimum
}
const canExpandDetail = (row: VisibleRow) =>
  hasCustomExpansion.value && (props.expandProps?.rowExpandable?.(row.record) ?? true)
const canExpandRow = (row: VisibleRow) => canExpandTree(row) || canExpandDetail(row)
const toggleRowExpansion = (record: T, expanded?: boolean) => {
  const node = findNodeByRecord(record)
  if (!node || (props.expandProps?.rowExpandable && !props.expandProps.rowExpandable(record)))
    return
  const minimum = props.expandProps?.strictTreeData === false ? 1 : 2
  if (!hasCustomExpansion.value && node.children.length < minimum) return
  const nextExpanded = expanded ?? !expandedKeys.value.has(node.key)
  if (nextExpanded === expandedKeys.value.has(node.key)) return
  const nextKeys = new Set(expandedKeys.value)
  if (nextExpanded) nextKeys.add(node.key)
  else nextKeys.delete(node.key)
  const result = [...nextKeys]
  if (props.expandedRowKeys === undefined) innerExpandedKeys.value = result
  emit('update:expandedRowKeys', result)
  emit('expanded-rows-change', result)
  emit('expand', record, nextExpanded)
}

const handleRowClick = (row: VisibleRow, event: MouseEvent) => {
  emit('row-click', row.record, row.index, event)
  const target = event.target as HTMLElement | null
  if (target?.closest('button, input, select, textarea, a, [role="button"]')) return
  if (props.expandProps?.expandRowByClick && canExpandDetail(row)) toggleRowExpansion(row.record)
}

interface ChangeOverrides {
  sorters?: TableSorterInfo<T>[]
  filters?: TableFilters
  current?: number
  pageSize?: number
}
const emitTableChange = (action: TableChangeAction, overrides: ChangeOverrides = {}) => {
  const sorters = overrides.sorters ?? activeSorters.value
  const filters = overrides.filters ?? activeFilters.value
  const size = overrides.pageSize ?? pageSize.value
  const roots = processTree(sourceTree.value, sorters, filters)
  const total = paginationConfig.value.total ?? roots.length
  const maxPage = Math.max(1, Math.ceil(total / size))
  const current = Math.min(maxPage, Math.max(1, overrides.current ?? currentPage.value))
  const pageRoots = getPagedTree(roots, current, size)
  const state: TablePaginationState = { current, pageSize: size, total }
  emit('change', state, sorters.length === 1 ? sorters[0]! : sorters, filters, {
    currentData: pageRoots.map((node) => node.record),
    currentAllData: roots.map((node) => node.record),
    action,
  })
}

const handleSort = (cell: TableHeaderCell<T>) => {
  if (cell.leafIndex === undefined) return
  const normalized = getLeafColumn(cell.leafIndex)
  const directions = normalized.column.sortDirections?.length
    ? normalized.column.sortDirections
    : (['ascend', 'descend'] as TableSortDirection[])
  const current = normalized.column.sortOrder ?? innerSortDirections.value[normalized.key]
  const currentIndex = current ? directions.indexOf(current) : -1
  const nextDirection =
    currentIndex === directions.length - 1 ? undefined : directions[currentIndex + 1]
  const nextDirections = { ...innerSortDirections.value }
  if (nextDirection) nextDirections[normalized.key] = nextDirection
  else delete nextDirections[normalized.key]

  const multiple =
    typeof normalized.column.sorter === 'object' && normalized.column.sorter.multiple !== undefined
  let nextSorters = multiple
    ? activeSorters.value.filter(
        (sorter) => String(sorter.field) !== String(normalized.field ?? normalized.key),
      )
    : []
  if (multiple) nextSorters = nextSorters.filter((sorter) => sorter.priority !== undefined)
  if (nextDirection) nextSorters.push(createSorterInfo(normalized, nextDirection))

  if (multiple) {
    columnModel.value.leafColumns.forEach(({ key, column }) => {
      if (typeof column.sorter !== 'object' || column.sorter.multiple === undefined) {
        delete nextDirections[key]
      }
    })
  } else {
    columnModel.value.leafColumns.forEach(({ key }) => delete nextDirections[key])
    if (nextDirection) nextDirections[normalized.key] = nextDirection
  }
  innerSortDirections.value = nextDirections
  emit('sort-change', nextSorters)
  emitTableChange('sort', { sorters: nextSorters })
}

const handleFilterConfirm = (normalized: TableNormalizedColumn<T>, values: TableFilterValue[]) => {
  const nextInnerFilters = { ...innerFilters.value }
  if (values.length) nextInnerFilters[normalized.key] = [...values]
  else delete nextInnerFilters[normalized.key]
  innerFilters.value = nextInnerFilters
  innerCurrent.value = 1
  const nextFilters = { ...activeFilters.value }
  if (values.length) nextFilters[normalized.key] = [...values]
  else delete nextFilters[normalized.key]
  emit('filter-change', nextFilters)
  emitTableChange('filter', { filters: nextFilters, current: 1 })
}
const setFilterVisible = (key: string, visible: boolean) => {
  openFilterKey.value = visible ? key : undefined
}

const handlePaginationChange = (current: number, size: number) => {
  const pageChanged = current !== currentPage.value
  const sizeChanged = size !== pageSize.value
  innerCurrent.value = current
  innerPageSize.value = size
  if (pageChanged) emit('page-change', current, size)
  if (sizeChanged) emit('page-size-change', size, current)
  if (pageChanged && props.rowSelection && !props.rowSelection.checkCrossPage) setSelectedKeys([])
  emitTableChange('paginate', { current, pageSize: size })
  if (pageChanged && props.scroll?.y) bodyRef.value?.scrollTo({ top: 0, behavior: 'smooth' })
}

const clearSelection = () => setSelectedKeys([])
const clearSort = () => {
  innerSortDirections.value = {}
  emit('sort-change', [])
  emitTableChange('sort', { sorters: [] })
}
const clearFilter = (field?: TableKey) => {
  const shouldClear = (key: string) => field === undefined || key === String(field)
  innerFilters.value = Object.fromEntries(
    Object.entries(innerFilters.value).filter(([key]) => !shouldClear(key)),
  )
  const nextFilters = Object.fromEntries(
    Object.entries(activeFilters.value).filter(([key]) => !shouldClear(key)),
  )
  innerCurrent.value = 1
  emit('filter-change', nextFilters)
  emitTableChange('filter', { filters: nextFilters, current: 1 })
}

const normalizeCallbackProps = (callbackProps: TableCellCallbackProps = {}) => {
  const { onDoubleClick, ...rest } = callbackProps
  return { ...rest, ...(onDoubleClick ? { onDblclick: onDoubleClick } : {}) }
}
const getRowProps = (row: VisibleRow) =>
  normalizeCallbackProps(props.onRow?.(row.record, row.index))
const getHeaderRowProps = (index: number) =>
  normalizeCallbackProps(props.onHeaderRow?.(props.columns, index))
const getCellProps = (column: BodyColumn, row: VisibleRow) =>
  normalizeCallbackProps(column.column?.column.onCell?.(row.record, row.index))
const getHeaderCellProps = (cell: TableHeaderCell<T>) =>
  normalizeCallbackProps(cell.column.onHeaderCell?.(cell.column, cell.leafIndex ?? 0))
const getHeaderContent = (cell: TableHeaderCell<T>): VNodeChild => {
  const slotProps = { column: cell.column, columnIndex: cell.leafIndex }
  const namedSlot = slots[`header-${cell.key}`]
  if (namedSlot) return namedSlot(slotProps)
  if (slots.header) return slots.header(slotProps)
  return cell.column.title ?? ''
}
const getCellContent = (normalized: TableNormalizedColumn<T>, row: VisibleRow): VNodeChild => {
  const column = normalized.column
  const value = getPath(row.record, column.dataIndex)
  const slotProps = {
    record: row.record,
    column,
    value,
    rowIndex: row.index,
    columnIndex: normalized.leafIndex,
  }
  const namedSlot =
    slots[`cell-${normalized.key}`] ?? (column.dataIndex ? slots[column.dataIndex] : undefined)
  if (namedSlot) return namedSlot(slotProps)
  if (slots.cell) return slots.cell(slotProps)
  if (column.render) return column.render(value, row.record, row.index)
  if (value === null || value === undefined || value === '')
    return column.placeholder ?? props.placeholder
  return String(value)
}
const getExpandedContent = (row: VisibleRow): VNodeChild => {
  if (slots.expandedRow) {
    return slots.expandedRow({ record: row.record, rowIndex: row.index, expanded: true })
  }
  return props.expandedRowRender?.(row.record, row.index) ?? null
}
const getSortDirection = (cell: TableHeaderCell<T>) => {
  if (cell.leafIndex === undefined) return undefined
  const normalized = getLeafColumn(cell.leafIndex)
  return normalized.column.sortOrder ?? innerSortDirections.value[normalized.key]
}
const isSortable = (cell: TableHeaderCell<T>) =>
  cell.leafIndex !== undefined && Boolean(cell.column.sorter)
const getAriaSort = (cell: TableHeaderCell<T>) => {
  if (!isSortable(cell)) return undefined
  const direction = getSortDirection(cell)
  return direction === 'ascend' ? 'ascending' : direction === 'descend' ? 'descending' : 'none'
}
const getSortTooltip = (cell: TableHeaderCell<T>) => {
  if (!props.showSorterTooltip) return undefined
  const direction = getSortDirection(cell)
  const directions = cell.column.sortDirections ?? ['ascend', 'descend']
  if (!direction) return directions[0] === 'descend' ? '点击降序' : '点击升序'
  const index = directions.indexOf(direction)
  if (index === directions.length - 1) return '取消排序'
  return directions[index + 1] === 'descend' ? '点击降序' : '点击升序'
}

defineExpose<TableExpose<T>>({
  clearSelection,
  toggleRowSelection,
  getSelectionRows: () => getSelectionRows(),
  toggleRowExpansion,
  clearSort,
  clearFilter,
  scrollTo: (options) => bodyRef.value?.scrollTo(options),
})
</script>

<style lang="scss" scoped>
/* 组件样式统一维护在 styles/components/table.scss */
</style>
