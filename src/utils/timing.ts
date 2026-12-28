export interface DebouncedFunction<Args extends unknown[]> {
  (...args: Args): void
  /** 清除尚未执行的调用。 */
  cancel: () => void
  /** 立即执行等待中的最新调用；没有等待任务时不做任何事。 */
  flush: () => void
}

export type ThrottledFunction<Args extends unknown[]> = DebouncedFunction<Args>

const normalizeWait = (wait: number): number => (Number.isFinite(wait) ? Math.max(0, wait) : 0)

/**
 * 防抖：连续调用只执行最后一次，等待时间从每次调用重新计算。
 * 仅负责调用调度；异步任务的结果、异常和取消请使用 createAsyncCallback。
 */
export function debounce<Args extends unknown[]>(
  callback: (...args: Args) => unknown,
  wait = 0,
): DebouncedFunction<Args> {
  const delay = normalizeWait(wait)
  let timer: ReturnType<typeof setTimeout> | undefined
  let latestArgs: Args | undefined

  const clearTimer = (): void => {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
  }

  const invoke = (): void => {
    timer = undefined
    const args = latestArgs
    latestArgs = undefined
    if (args) callback(...args)
  }

  const debounced = (...args: Args): void => {
    latestArgs = args
    clearTimer()
    timer = setTimeout(invoke, delay)
  }

  const cancel = (): void => {
    clearTimer()
    latestArgs = undefined
  }

  const flush = (): void => {
    if (timer === undefined) return
    clearTimer()
    invoke()
  }

  return Object.assign(debounced, { cancel, flush })
}

/**
 * 节流：窗口开始时立即执行，窗口内保留最新参数，并在结束时补一次尾部调用。
 * cancel 会同时清除尾部调用和当前窗口；flush 可立即执行等待中的尾部调用。
 */
export function throttle<Args extends unknown[]>(
  callback: (...args: Args) => unknown,
  wait = 0,
): ThrottledFunction<Args> {
  const delay = normalizeWait(wait)
  let timer: ReturnType<typeof setTimeout> | undefined
  let latestArgs: Args | undefined
  let lastInvokedAt: number | undefined

  const clearTimer = (): void => {
    if (timer === undefined) return
    clearTimeout(timer)
    timer = undefined
  }

  const invoke = (args: Args): void => {
    lastInvokedAt = Date.now()
    callback(...args)
  }

  const invokeTrailing = (): void => {
    timer = undefined
    const args = latestArgs
    latestArgs = undefined
    if (args) invoke(args)
  }

  const throttled = (...args: Args): void => {
    const now = Date.now()
    if (lastInvokedAt === undefined) {
      invoke(args)
      return
    }

    const remaining = delay - (now - lastInvokedAt)
    if (remaining <= 0) {
      clearTimer()
      latestArgs = undefined
      invoke(args)
      return
    }

    latestArgs = args
    if (timer === undefined) timer = setTimeout(invokeTrailing, remaining)
  }

  const cancel = (): void => {
    clearTimer()
    latestArgs = undefined
    lastInvokedAt = undefined
  }

  const flush = (): void => {
    if (timer === undefined) return
    clearTimer()
    invokeTrailing()
  }

  return Object.assign(throttled, { cancel, flush })
}
