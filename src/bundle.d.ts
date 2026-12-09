// element-like 的公共类型声明：与 bundle.ts 的运行时导出逐一对应。
// 手写维护而非构建生成（如 vite-plugin-dts），公共 API 面小且稳定；
// 新增组件在 bundle.ts 登记后，须同步在此登记导出与 GlobalComponents（见 docs/packaging.md）。
// 除模块导出外，还通过 declare module 'vue' 增强 GlobalComponents，
// 让使用方模板里的 <el-like-button> 等标签获得 Volar 的组件解析与提示。
import type { App, Component, CSSProperties, VNodeChild } from 'vue'

// withInstall 装配后的组件形态：组件本身 + install 方法（app.use 直接可用）
export interface SFCWithInstall<T> extends Component {
  install: (app: App) => void
}

export const install: (app: App) => void

export const ElLikeIcon: SFCWithInstall<Component>
export const ElLikeButton: SFCWithInstall<Component>
export const ElLikeInput: SFCWithInstall<Component>
export const ElLikeTabs: SFCWithInstall<Component>
export const ElLikeTabPane: SFCWithInstall<Component>
export const ElLikeCard: SFCWithInstall<Component>
export const ElLikeDialog: SFCWithInstall<Component>
export const ElLikePager: SFCWithInstall<Component>
export const ElLikeCollapse: SFCWithInstall<Component>
export const ElLikeCollapseItem: SFCWithInstall<Component>
export const ElLikeTooltip: SFCWithInstall<Component>
export const ElLikeDropdown: SFCWithInstall<Component>
export const ElLikeVirtualList: SFCWithInstall<Component>
export const ElLikeCascader: SFCWithInstall<Component>
export const ElLikeCountUp: SFCWithInstall<Component>
export const ElLikeStaggerList: SFCWithInstall<Component>
export const ElLikeTable: SFCWithInstall<Component>

export type TabName = string | number

export type InputType = 'text' | 'password' | 'email' | 'search' | 'tel' | 'url' | 'number'
export interface InputExpose {
  focus: () => void
  blur: () => void
  select: () => void
}

export type CountUpEasingName = 'linear' | 'easeOut' | 'easeInOut'
export type CountUpEasingFunction = (progress: number) => number
export type CountUpEasing = CountUpEasingName | CountUpEasingFunction
export type CountUpFormatter = (value: number) => string
export interface CountUpExpose {
  start: () => void
  pause: () => void
  resume: () => void
  reset: () => void
}
export interface CountUpSlotProps {
  value: number
  formattedValue: string
}

export type StaggerListKey = string | number | symbol
export type StaggerListItemKey<T> = string | ((item: T, index: number) => StaggerListKey)
export interface StaggerListProps<T = unknown> {
  items: readonly T[]
  itemKey?: StaggerListItemKey<T>
  tag?: string
  itemTag?: string
  delay?: number
  interval?: number
  duration?: number
  distance?: number
}
export interface StaggerListSlotProps<T = unknown> {
  item: T
  index: number
}

export type CascaderNodeValue = string | number
export type CascaderValue = CascaderNodeValue | CascaderNodeValue[] | CascaderNodeValue[][] | null
export interface CascaderOption {
  value?: CascaderNodeValue
  label?: string
  disabled?: boolean
  leaf?: boolean
  children?: CascaderOption[]
  [key: string]: unknown
}
export interface CascaderNode {
  data: CascaderOption
  value: CascaderNodeValue
  label: string
  level: number
  leaf: boolean
  disabled: boolean
  loading: boolean
  loaded: boolean
  parent: CascaderNode | null
  children: CascaderNode[]
  pathValues: CascaderNodeValue[]
}
export type CascaderLazyLoad = (
  node: CascaderNode,
  resolve: (data?: CascaderOption[]) => void,
) => void | CascaderOption[] | Promise<void | CascaderOption[]>
export interface CascaderConfig {
  expandTrigger?: 'click' | 'hover'
  multiple?: boolean
  checkStrictly?: boolean
  emitPath?: boolean
  lazy?: boolean
  lazyLoad?: CascaderLazyLoad
  value?: string
  label?: string
  children?: string
  disabled?: string
  leaf?: string
}
export type CascaderSize = 'large' | 'default' | 'small'
export type CascaderPlacement = 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end'
export type CascaderFilterMethod = (node: CascaderNode, keyword: string) => boolean
export type CascaderBeforeFilter = (keyword: string) => boolean | Promise<boolean>
export interface CascaderExpose {
  focus: () => void
  blur: () => void
  toggleDropDownVisible: (visible?: boolean) => void
  updatePopperPosition: () => void
  getCheckedNodes: (leafOnly?: boolean) => CascaderNode[]
}

export type VirtualListKey = string | number
export type ScrollAlign = 'start' | 'center' | 'end'
export interface VirtualListRange {
  startIndex: number
  endIndex: number
}
export interface VirtualListExpose {
  scrollToIndex: (index: number, align?: ScrollAlign) => void
  scrollToOffset: (offset: number) => void
}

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
  title?: string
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
  render?: (value: unknown, record: T, index: number) => VNodeChild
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

declare const _default: {
  install: (app: App) => void
  ElLikeIcon: typeof ElLikeIcon
  ElLikeButton: typeof ElLikeButton
  ElLikeInput: typeof ElLikeInput
  ElLikeTabs: typeof ElLikeTabs
  ElLikeTabPane: typeof ElLikeTabPane
  ElLikeCard: typeof ElLikeCard
  ElLikeDialog: typeof ElLikeDialog
  ElLikePager: typeof ElLikePager
  ElLikeCollapse: typeof ElLikeCollapse
  ElLikeCollapseItem: typeof ElLikeCollapseItem
  ElLikeTooltip: typeof ElLikeTooltip
  ElLikeDropdown: typeof ElLikeDropdown
  ElLikeVirtualList: typeof ElLikeVirtualList
  ElLikeCascader: typeof ElLikeCascader
  ElLikeCountUp: typeof ElLikeCountUp
  ElLikeStaggerList: typeof ElLikeStaggerList
  ElLikeTable: typeof ElLikeTable
}

export default _default

declare module 'vue' {
  export interface GlobalComponents {
    ElLikeIcon: typeof ElLikeIcon
    ElLikeButton: typeof ElLikeButton
    ElLikeInput: typeof ElLikeInput
    ElLikeTabs: typeof ElLikeTabs
    ElLikeTabPane: typeof ElLikeTabPane
    ElLikeCard: typeof ElLikeCard
    ElLikeDialog: typeof ElLikeDialog
    ElLikePager: typeof ElLikePager
    ElLikeCollapse: typeof ElLikeCollapse
    ElLikeCollapseItem: typeof ElLikeCollapseItem
    ElLikeTooltip: typeof ElLikeTooltip
    ElLikeDropdown: typeof ElLikeDropdown
    ElLikeVirtualList: typeof ElLikeVirtualList
    ElLikeCascader: typeof ElLikeCascader
    ElLikeCountUp: typeof ElLikeCountUp
    ElLikeTable: typeof ElLikeTable
  }
}
