import type { CSSProperties, VNodeChild } from 'vue'

export type TableKey = string | number
export type TableData = Record<string, unknown>
export type TableSortDirection = 'ascend' | 'descend'
export type TableFilterValue = string | number | boolean
export type TableSize = 'default' | 'middle' | 'small' | 'mini'
export type TableFixed = 'left' | 'right'
export type TablePagePosition = 'br' | 'bl' | 'tr' | 'tl' | 'topCenter' | 'bottomCenter'
export type TableChangeAction = 'paginate' | 'sort' | 'filter'

export interface TableFilterOption {
  text: string
  value: TableFilterValue
}

export type TableSorterFn<T extends object = TableData> = (a: T, b: T) => number

export interface TableSorter<T extends object = TableData> {
  compare?: TableSorterFn<T>
  multiple?: number
}

export interface TableCellCallbackProps {
  onClick?: (event: MouseEvent) => void
  onDoubleClick?: (event: MouseEvent) => void
  onDblclick?: (event: MouseEvent) => void
  onContextMenu?: (event: MouseEvent) => void
  onContextmenu?: (event: MouseEvent) => void
  onMouseEnter?: (event: MouseEvent) => void
  onMouseenter?: (event: MouseEvent) => void
  onMouseLeave?: (event: MouseEvent) => void
  onMouseleave?: (event: MouseEvent) => void
  class?: string | string[]
  style?: CSSProperties
  [name: string]: unknown
}

export interface TableColumn<T extends object = TableData> {
  /** 列标题；动态标题请使用 header 或 header-字段名 插槽。 */
  title?: string
  /** 支持 a[0].b.c 形式的数据路径。 */
  dataIndex?: string
  key?: TableKey
  width?: number | string
  align?: 'left' | 'center' | 'right'
  fixed?: TableFixed
  ellipsis?: boolean
  className?: string | string[]
  headerCellStyle?: CSSProperties
  bodyCellStyle?: CSSProperties
  cellStyle?: CSSProperties
  placeholder?: string
  children?: TableColumn<T>[]
  colSpan?: number
  rowSpan?: number
  /** Vue 渲染函数版本；同名列插槽优先级更高。 */
  render?: (value: unknown, record: T, index: number) => VNodeChild
  /** true 表示仅派发事件，由调用方完成服务端排序。 */
  sorter?: boolean | TableSorterFn<T> | TableSorter<T>
  defaultSortOrder?: TableSortDirection
  sortOrder?: TableSortDirection
  sortDirections?: TableSortDirection[]
  filters?: TableFilterOption[]
  defaultFilters?: TableFilterValue[]
  filteredValue?: TableFilterValue[]
  filterMultiple?: boolean
  onFilter?: (value: TableFilterValue, record: T) => boolean
  onHeaderCell?: (column: TableColumn<T>, index: number) => TableCellCallbackProps
  onCell?: (record: T, index: number) => TableCellCallbackProps
}

export interface TableBorder {
  wrapper?: boolean
  headerCell?: boolean
  bodyCell?: boolean
  cell?: boolean
}

export interface TableScroll {
  x?: number | string | boolean
  y?: number | string | boolean
}

export interface TableLoading {
  text?: string
}

export interface TableExpandProps<T extends object = TableData> {
  width?: number
  columnTitle?: string
  rowExpandable?: (record: T) => boolean
  expandRowByClick?: boolean
  strictTreeData?: boolean
  icon?: (props: { expanded: boolean; record: T }) => VNodeChild
}

export interface TableCheckboxProps {
  disabled?: boolean
  name?: string
  ariaLabel?: string
}

export interface TableRowSelection<T extends object = TableData> {
  type?: 'checkbox' | 'radio'
  checkAll?: boolean
  /** 默认为 true；false 时父子节点联动选择。 */
  checkStrictly?: boolean
  checkCrossPage?: boolean
  columnTitle?: string
  columnWidth?: number
  fixed?: boolean
  selectedRowKeys?: TableKey[]
  preserveSelectedRowKeys?: boolean
  checkboxProps?: (record: T) => TableCheckboxProps
  renderCell?: (originNode: VNodeChild, checked: boolean, record: T) => VNodeChild
}

export interface TablePagination {
  current?: number
  pageSize?: number
  total?: number
  defaultCurrent?: number
  defaultPageSize?: number
  disabled?: boolean
  hideOnSinglePage?: boolean
  showTotal?: boolean | ((total: number, range: [number, number]) => VNodeChild)
  sizeCanChange?: boolean
  sizeOptions?: number[]
  pageSizeChangeResetCurrent?: boolean
  showJumper?: boolean
  simple?: boolean
}

export interface TableSorterInfo<T extends object = TableData> {
  direction?: TableSortDirection
  field?: TableKey
  sorterFn?: TableSorterFn<T>
  priority?: number
}

export type TableFilters = Record<string, TableFilterValue[]>

export interface TablePaginationState {
  current: number
  pageSize: number
  total: number
}

export interface TableChangeExtra<T extends object = TableData> {
  currentData: T[]
  currentAllData: T[]
  action: TableChangeAction
}

export interface TableProps<T extends object = TableData> {
  columns?: TableColumn<T>[]
  data?: T[]
  rowKey?: string | ((record: T) => TableKey)
  border?: boolean | TableBorder
  borderCell?: boolean
  hover?: boolean
  stripe?: boolean
  size?: TableSize
  loading?: boolean | TableLoading
  noDataElement?: string
  showHeader?: boolean
  showSorterTooltip?: boolean
  tableLayoutFixed?: boolean
  pagination?: boolean | TablePagination
  pagePosition?: TablePagePosition
  scroll?: TableScroll
  rowClassName?: (record: T, index: number) => string
  onRow?: (record: T, index: number) => TableCellCallbackProps
  onHeaderRow?: (columns: TableColumn<T>[], index: number) => TableCellCallbackProps
  placeholder?: string
  childrenColumnName?: string
  indentSize?: number
  defaultExpandAllRows?: boolean
  expandedRowKeys?: TableKey[]
  defaultExpandedRowKeys?: TableKey[]
  expandedRowRender?: (record: T, index: number) => VNodeChild
  expandProps?: TableExpandProps<T>
  rowSelection?: TableRowSelection<T>
  footer?: (currentPageData: T[]) => VNodeChild
  summary?: (currentData: T[]) => VNodeChild
}

export interface TableCellSlotProps<T extends object = TableData> {
  record: T
  column: TableColumn<T>
  value: unknown
  rowIndex: number
  columnIndex: number
}

export interface TableExpandSlotProps<T extends object = TableData> {
  record: T
  rowIndex: number
  expanded: boolean
}

export interface TableExpose<T extends object = TableData> {
  clearSelection: () => void
  toggleRowSelection: (record: T, selected?: boolean) => void
  getSelectionRows: () => T[]
  toggleRowExpansion: (record: T, expanded?: boolean) => void
  clearSort: () => void
  clearFilter: (field?: TableKey) => void
  scrollTo: (options: ScrollToOptions) => void
}
