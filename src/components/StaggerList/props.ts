export type StaggerListKey = string | number | symbol

export type StaggerListItemKey<T> = string | ((item: T, index: number) => StaggerListKey)

export interface StaggerListProps<T = unknown> {
  /** 列表数据 */
  items: readonly T[]
  /** 对象字段名或稳定 key 的取值函数；未提供时使用索引 */
  itemKey?: StaggerListItemKey<T>
  /** 列表容器标签 */
  tag?: string
  /** 每个列表项的标签 */
  itemTag?: string
  /** 第一张卡片的入场延迟，单位 ms */
  delay?: number
  /** 相邻卡片的入场间隔，单位 ms */
  interval?: number
  /** 容器与卡片的过渡时长，单位 ms */
  duration?: number
  /** 入场前的纵向偏移，单位 px；负数表示从上方进入 */
  distance?: number
}

export interface StaggerListSlotProps<T = unknown> {
  item: T
  index: number
}
