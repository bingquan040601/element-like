import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAsyncCallback } from '../index'

interface Deferred<T> {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (reason: unknown) => void
}

const createDeferred = <T>(): Deferred<T> => {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

const flushPromises = async (): Promise<void> => {
  await Promise.resolve()
  await Promise.resolve()
}

describe('createAsyncCallback', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('debounces async callbacks and delivers the latest result', async () => {
    const callback = vi.fn<(signal: AbortSignal, value: string) => Promise<string>>(
      async (_signal, value) => `${value}:done`,
    )
    const onSuccess = vi.fn<(result: string, value?: string) => void>()
    const run = createAsyncCallback(callback, { wait: 100, onSuccess })

    run('first')
    run('second')
    await vi.advanceTimersByTimeAsync(99)
    expect(callback).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(1)
    expect(callback).toHaveBeenCalledOnce()
    expect(callback.mock.calls[0]?.[1]).toBe('second')
    expect(onSuccess).toHaveBeenCalledWith('second:done', 'second')
  })

  it('aborts stale work and ignores an old response under throttling', async () => {
    const first = createDeferred<string>()
    const second = createDeferred<string>()
    const signals: AbortSignal[] = []
    const onSuccess = vi.fn<(result: string, value?: string) => void>()
    const onError = vi.fn<(error: Error, value?: string) => void>()
    const callback = vi.fn<(signal: AbortSignal, value: string) => Promise<string>>(
      (signal, value) => {
        signals.push(signal)
        return value === 'first' ? first.promise : second.promise
      },
    )
    const run = createAsyncCallback(callback, {
      wait: 100,
      strategy: 'throttle',
      onSuccess,
      onError,
    })

    run('first')
    run('second')
    expect(signals[0]?.aborted).toBe(true)

    first.resolve('stale')
    await flushPromises()
    expect(onSuccess).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(100)
    second.resolve('fresh')
    await flushPromises()
    expect(onSuccess).toHaveBeenCalledExactlyOnceWith('fresh', 'second')
  })

  it('keeps timers, versions and controllers isolated between instances', async () => {
    const firstSuccess = vi.fn<(result: string, value: string) => void>()
    const secondSuccess = vi.fn<(result: string, value: string) => void>()
    const first = createAsyncCallback(async (_signal: AbortSignal, value: string) => value, {
      onSuccess: firstSuccess,
    })
    const second = createAsyncCallback(async (_signal: AbortSignal, value: string) => value, {
      onSuccess: secondSuccess,
    })

    first('first')
    second('second')
    first.cancel()
    await vi.advanceTimersByTimeAsync(0)

    expect(firstSuccess).not.toHaveBeenCalled()
    expect(secondSuccess).toHaveBeenCalledWith('second', 'second')
  })

  it('cancels active work without reporting its late result or error', async () => {
    const deferred = createDeferred<string>()
    const onSuccess = vi.fn<(result: string, value?: string) => void>()
    const onError = vi.fn<(error: Error, value?: string) => void>()
    let signal: AbortSignal | undefined
    const run = createAsyncCallback(
      (currentSignal: AbortSignal) => {
        signal = currentSignal
        return deferred.promise
      },
      { strategy: 'throttle', onSuccess, onError },
    )

    run()
    run.cancel()
    expect(signal?.aborted).toBe(true)

    deferred.resolve('stale')
    await flushPromises()
    expect(onSuccess).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
  })

  it('normalizes current errors and flushes pending calls immediately', async () => {
    const onError = vi.fn<(error: Error, value?: string) => void>()
    const run = createAsyncCallback(
      async (_signal: AbortSignal, reason: string) => {
        throw reason
      },
      { wait: 100, onError },
    )

    run('failed')
    run.flush()
    await flushPromises()

    expect(onError).toHaveBeenCalledOnce()
    const [error, argument] = onError.mock.calls[0] as [Error, string]
    expect(error).toBeInstanceOf(Error)
    expect(error.message).toBe('failed')
    expect(argument).toBe('failed')
  })
})
