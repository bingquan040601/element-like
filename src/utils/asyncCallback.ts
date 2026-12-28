import { debounce, throttle } from './timing'

export type AsyncCallbackStrategy = 'debounce' | 'throttle'

export interface AsyncCallbackOptions<Args extends unknown[], Result> {
  /** 调度等待时间，单位毫秒；非法值和负数按 0 处理。 */
  wait?: number
  /** 调度策略，默认 debounce。 */
  strategy?: AsyncCallbackStrategy
  /** 仅最新一次有效调用成功后触发；result 后跟随本次原始参数。 */
  onSuccess?: (result: Result, ...args: Args) => void
  /** 仅最新一次有效调用失败后触发；主动取消和过期调用不会触发。 */
  onError?: (error: Error, ...args: Args) => void
}

export interface AsyncCallbackController<Args extends unknown[]> {
  (...args: Args): void
  /** 清除等待任务、中止当前请求，并忽略其后续结果或异常。 */
  cancel: () => void
  /** 立即执行等待中的最新调用，不改变当前节流/防抖实例的其他状态。 */
  flush: () => void
}

const toError = (reason: unknown): Error =>
  reason instanceof Error ? reason : new Error(String(reason))

/**
 * 创建独立的异步回调实例。闭包分别保存每个实例的调度器、调用序号和控制器，
 * 新调用立即使旧调用失效并尝试中止它；只有最新调用会向 onSuccess/onError 交付结果。
 *
 * callback 应把 signal 传给底层异步任务。业务状态更新放在 onSuccess/onError 中，
 * 不要在 callback 内直接更新，否则工厂无法撤销旧任务自身产生的副作用。
 */
export function createAsyncCallback<Args extends unknown[], Result>(
  callback: (signal: AbortSignal, ...args: Args) => Promise<Result>,
  options: AsyncCallbackOptions<Args, Result> = {},
): AsyncCallbackController<Args> {
  const { wait = 0, strategy = 'debounce', onSuccess, onError } = options
  let version = 0
  let controller: AbortController | undefined

  const execute = async (...args: Args): Promise<void> => {
    const currentVersion = version
    const currentController = new AbortController()
    controller = currentController

    try {
      const result = await callback(currentController.signal, ...args)
      if (currentVersion !== version) return
      onSuccess?.(result, ...args)
    } catch (reason) {
      if (currentVersion !== version) return
      onError?.(toError(reason), ...args)
    } finally {
      if (currentVersion === version) controller = undefined
    }
  }

  const schedule = strategy === 'throttle' ? throttle(execute, wait) : debounce(execute, wait)

  const run = (...args: Args): void => {
    // 调用发生时就作废旧任务，而不是等新任务真正开始，覆盖防抖等待窗口。
    version += 1
    controller?.abort()
    controller = undefined
    schedule(...args)
  }

  const cancel = (): void => {
    version += 1
    schedule.cancel()
    controller?.abort()
    controller = undefined
  }

  return Object.assign(run, { cancel, flush: schedule.flush })
}
