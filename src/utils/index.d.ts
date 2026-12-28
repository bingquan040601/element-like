// element-like/utils 的公共类型声明；新增或调整公开 API 时与 index.ts 同步。
export declare const toPath: (path: string) => string[]
export declare const getPath: (record: object, path?: string) => unknown

export interface DebouncedFunction<Args extends unknown[]> {
  (...args: Args): void
  cancel: () => void
  flush: () => void
}

export type ThrottledFunction<Args extends unknown[]> = DebouncedFunction<Args>

export declare function debounce<Args extends unknown[]>(
  callback: (...args: Args) => unknown,
  wait?: number,
): DebouncedFunction<Args>

export declare function throttle<Args extends unknown[]>(
  callback: (...args: Args) => unknown,
  wait?: number,
): ThrottledFunction<Args>

export type AsyncCallbackStrategy = 'debounce' | 'throttle'

export interface AsyncCallbackOptions<Args extends unknown[], Result> {
  wait?: number
  strategy?: AsyncCallbackStrategy
  onSuccess?: (result: Result, ...args: Args) => void
  onError?: (error: Error, ...args: Args) => void
}

export interface AsyncCallbackController<Args extends unknown[]> {
  (...args: Args): void
  cancel: () => void
  flush: () => void
}

export declare function createAsyncCallback<Args extends unknown[], Result>(
  callback: (signal: AbortSignal, ...args: Args) => Promise<Result>,
  options?: AsyncCallbackOptions<Args, Result>,
): AsyncCallbackController<Args>
