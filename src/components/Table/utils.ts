import type { TableColumn, TableData, TableKey } from './props'

const pathCache = new Map<string, string[]>()

/** 将 a[0].b、c["d"] 等路径转为安全的属性片段，不依赖 lodash。 */
export const toPath = (path: string): string[] => {
  const cached = pathCache.get(path)
  if (cached) return cached

  const result: string[] = []
  const segmentPattern = /[^.[\]]+|\[(?:'([^']*)'|"([^"]*)"|([^\]]+))\]/g
  for (const match of path.matchAll(segmentPattern)) {
    result.push(match[1] ?? match[2] ?? match[3] ?? match[0])
  }
  pathCache.set(path, result)
  return result
}

export const getPath = (record: object, path?: string): unknown => {
  if (!path) return undefined
  let current: unknown = record
  for (const segment of toPath(path)) {
    if ((typeof current !== 'object' && typeof current !== 'function') || current === null) {
      return undefined
    }
    current = (current as Record<string, unknown>)[segment]
  }
  return current
}

export const getChildren = <T extends object>(record: T, field: string): T[] => {
  const children = (record as Record<string, unknown>)[field]
  return Array.isArray(children) ? (children as T[]) : []
}

export const getColumnField = <T extends object>(column: TableColumn<T>): TableKey | undefined =>
  column.key ?? column.dataIndex

export const getColumnKey = <T extends object>(
  column: TableColumn<T>,
  fallback: TableKey,
): string => String(getColumnField(column) ?? fallback)

export interface TableNormalizedColumn<T extends object = TableData> {
  column: TableColumn<T>
  key: string
  field?: TableKey
  leafIndex: number
}

export interface TableHeaderCell<T extends object = TableData> {
  column: TableColumn<T>
  key: string
  rowSpan: number
  colSpan: number
  depth: number
  /** 叶子列才有 leafIndex；分组列使用起止索引计算固定位置。 */
  leafIndex?: number
  startLeafIndex: number
  endLeafIndex: number
}

export interface TableColumnModel<T extends object = TableData> {
  leafColumns: TableNormalizedColumn<T>[]
  headerRows: TableHeaderCell<T>[][]
  depth: number
}

const getColumnDepth = <T extends object>(columns: TableColumn<T>[]): number => {
  let depth = 1
  for (const column of columns) {
    if (column.children?.length) depth = Math.max(depth, 1 + getColumnDepth(column.children))
  }
  return depth
}

/** 同时生成扁平叶子列和带 rowSpan/colSpan 的多级表头矩阵。 */
export const buildColumnModel = <T extends object>(
  columns: TableColumn<T>[],
): TableColumnModel<T> => {
  const leafColumns: TableNormalizedColumn<T>[] = []
  const depth = getColumnDepth(columns)
  const headerRows: TableHeaderCell<T>[][] = Array.from({ length: depth }, () => [])

  const visit = (items: TableColumn<T>[], level: number, parentPath: string) => {
    items.forEach((column, index) => {
      const path = `${parentPath}.${index}`
      const key = getColumnKey(column, path)
      const startLeafIndex = leafColumns.length
      const children = column.children?.filter(Boolean) ?? []
      const targetRow = headerRows[level]
      if (!targetRow) return

      if (children.length) {
        const groupCell: TableHeaderCell<T> = {
          column,
          key,
          rowSpan: 1,
          colSpan: 0,
          depth: level,
          startLeafIndex,
          endLeafIndex: startLeafIndex,
        }
        targetRow.push(groupCell)
        visit(children, level + 1, path)
        groupCell.colSpan = Math.max(1, leafColumns.length - startLeafIndex)
        groupCell.endLeafIndex = Math.max(startLeafIndex, leafColumns.length - 1)
        return
      }

      const leafIndex = leafColumns.length
      leafColumns.push({ column, key, field: getColumnField(column), leafIndex })
      targetRow.push({
        column,
        key,
        rowSpan: depth - level,
        colSpan: 1,
        depth: level,
        leafIndex,
        startLeafIndex: leafIndex,
        endLeafIndex: leafIndex,
      })
    })
  }

  visit(columns, 0, 'column')
  return { leafColumns, headerRows, depth }
}

export const compareValues = (a: unknown, b: unknown): number => {
  if (Object.is(a, b)) return 0
  if (a === null || a === undefined || a === '') return 1
  if (b === null || b === undefined || b === '') return -1
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime()
  if (typeof a === 'number' && typeof b === 'number') return a - b
  if (typeof a === 'bigint' && typeof b === 'bigint') return a < b ? -1 : 1
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
}

export const toPositiveInteger = (value: number | undefined, fallback: number): number => {
  if (value === undefined || !Number.isFinite(value) || value <= 0) return fallback
  return Math.max(1, Math.trunc(value))
}

export const toCssSize = (value: number | string | boolean | undefined): string | undefined => {
  if (typeof value === 'number') return `${value}px`
  if (typeof value === 'string') return value
  return undefined
}
