import { onScopeDispose, ref, shallowRef, watch } from 'vue'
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

/**
 * 通用异步请求 composable：支持自动/手动请求、真实取消、防抖和竞态处理。
 *
 * fetcher 必须是返回 Promise 的函数，而不是已经创建的 Promise。调用方应将
 * signal 继续传给 fetch / request；未传递 signal 时仍会忽略无效返回，但无法
 * 真正中止底层网络请求。debounce 只作用于 deps 触发的自动请求。
 */
export function useFetch<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: WatchSource | WatchSource[] = [],
  { immediate = true, debounce = 0 }: UseFetchOptions = {},
): UseFetchResult<T> {
  const data = shallowRef<T | null>(null)
  const error = shallowRef<Error | null>(null)
  const isLoading = ref(immediate)
  let requestId = 0
  let controller: AbortController | undefined
  let debounceTimer: ReturnType<typeof setTimeout> | undefined

  const clearDebounce = (): void => {
    if (debounceTimer === undefined) return
    clearTimeout(debounceTimer)
    debounceTimer = undefined
  }

  const abort = (): void => {
    clearDebounce()
    if (!controller) return

    // 先让请求失效，再同步触发 abort，避免 AbortError 被当作本次请求异常。
    requestId++
    controller.abort()
    controller = undefined
    isLoading.value = false
  }

  const refetch = async (): Promise<boolean> => {
    // 手动请求优先，取消尚未执行的自动防抖请求。
    clearDebounce()
    const currentId = ++requestId
    controller?.abort()

    const currentController = new AbortController()
    controller = currentController
    isLoading.value = true
    error.value = null

    try {
      // await 同时接管 fetcher 的同步抛错和 Promise reject。
      const result = await fetcher(currentController.signal)
      if (currentId !== requestId) return false
      data.value = result
      return true
    } catch (reason) {
      if (currentId !== requestId) return false
      error.value = reason instanceof Error ? reason : new Error(String(reason))
      return false
    } finally {
      // 旧请求不能提前结束新请求的 loading，也不能清掉新请求的 controller。
      if (currentId === requestId) {
        isLoading.value = false
        controller = undefined
      }
    }
  }

  watch(deps, () => {
    if (debounce <= 0) {
      void refetch()
      return
    }

    // 搜索条件已经变化，立即取消旧请求，只延迟新请求的发起。
    abort()
    debounceTimer = setTimeout(() => {
      debounceTimer = undefined
      void refetch()
    }, debounce)
  })

  if (immediate) void refetch()

  onScopeDispose(abort)

  return { data, error, isLoading, refetch, abort }
}
