// element-like/composables 的公共类型声明；新增或调整公开 API 时与 index.ts 同步。
import type { Ref, ShallowRef, WatchSource } from 'vue'

export interface UseFetchOptions {
  /** 是否立即发起首次请求；false 时仍可手动调用 refetch。 */
  immediate?: boolean
  /** deps 自动请求的防抖毫秒数；首次请求和手动 refetch 不受影响。默认 0。 */
  debounce?: number
}

export interface UseFetchResult<T> {
  /** 最近一次有效请求成功返回的数据；重新请求期间保留旧数据。 */
  data: ShallowRef<T | null>
  /** 最近一次有效请求产生的异常；开始新请求时清空。 */
  error: ShallowRef<Error | null>
  /** 最新请求是否仍在进行中；防抖等待期间不计入网络加载。 */
  isLoading: Ref<boolean>
  /** 手动发起请求；仅最新请求成功时返回 true，失败、过期或取消返回 false。 */
  refetch: () => Promise<boolean>
  /** 取消当前网络请求以及尚未执行的防抖请求，保留已有数据和异常。 */
  abort: () => void
}

export declare function useFetch<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps?: WatchSource | WatchSource[],
  options?: UseFetchOptions,
): UseFetchResult<T>
