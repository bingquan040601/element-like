import { flushPromises } from '@vue/test-utils'
import { effectScope, nextTick, ref } from 'vue'
import type { EffectScope } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useFetch } from '../useFetch'

const createDeferred = <T>() => {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise
    reject = rejectPromise
  })
  return { promise, resolve, reject }
}

const createAbortableDeferred = <T>(signal: AbortSignal) => {
  const deferred = createDeferred<T>()
  const rejectAbort = () => {
    deferred.reject(new DOMException('The operation was aborted', 'AbortError'))
  }
  if (signal.aborted) rejectAbort()
  else signal.addEventListener('abort', rejectAbort, { once: true })
  return deferred
}

let scope: EffectScope | undefined

afterEach(() => {
  scope?.stop()
  scope = undefined
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useFetch', () => {
  it('fetches immediately and refetches when a dependency changes', async () => {
    const userId = ref(1)
    const fetcher = vi.fn<(id: number) => Promise<string>>((id) => Promise.resolve(`user-${id}`))
    scope = effectScope()
    const state = scope.run(() => useFetch(() => fetcher(userId.value), [userId]))!

    expect(fetcher).toHaveBeenCalledWith(1)
    expect(state.isLoading.value).toBe(true)
    await flushPromises()
    expect(state.data.value).toBe('user-1')
    expect(state.isLoading.value).toBe(false)

    userId.value = 2
    await nextTick()
    expect(fetcher).toHaveBeenCalledWith(2)
    await flushPromises()
    expect(state.data.value).toBe('user-2')
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('supports manual requests and retains previous data while refreshing', async () => {
    const refreshing = createDeferred<string>()
    const fetcher = vi
      .fn<() => Promise<string>>()
      .mockResolvedValueOnce('cached')
      .mockReturnValueOnce(refreshing.promise)
    scope = effectScope()
    const state = scope.run(() => useFetch(fetcher, [], { immediate: false }))!

    expect(fetcher).not.toHaveBeenCalled()
    expect(state.isLoading.value).toBe(false)

    await expect(state.refetch()).resolves.toBe(true)
    expect(state.data.value).toBe('cached')

    const request = state.refetch()
    expect(state.data.value).toBe('cached')
    expect(state.isLoading.value).toBe(true)
    refreshing.resolve('fresh')
    await request

    expect(state.data.value).toBe('fresh')
    expect(state.isLoading.value).toBe(false)
  })

  it('normalizes errors and clears them when a new request starts', async () => {
    const retrying = createDeferred<string>()
    const fetcher = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce('network failed')
      .mockReturnValueOnce(retrying.promise)
    scope = effectScope()
    const state = scope.run(() => useFetch(fetcher, [], { immediate: false }))!

    await expect(state.refetch()).resolves.toBe(false)
    expect(state.error.value).toBeInstanceOf(Error)
    expect(state.error.value?.message).toBe('network failed')
    expect(state.isLoading.value).toBe(false)

    const request = state.refetch()
    expect(state.error.value).toBeNull()
    retrying.resolve('recovered')
    await request
    expect(state.data.value).toBe('recovered')
  })

  it('aborts the previous request and ignores its stale result', async () => {
    const first = createDeferred<string>()
    const second = createDeferred<string>()
    const signals: AbortSignal[] = []
    const fetcher = vi
      .fn<(signal: AbortSignal) => Promise<string>>()
      .mockImplementationOnce((signal) => {
        signals.push(signal)
        return first.promise
      })
      .mockImplementationOnce((signal) => {
        signals.push(signal)
        return second.promise
      })
    scope = effectScope()
    const state = scope.run(() => useFetch(fetcher))!

    const latestRequest = state.refetch()
    expect(signals[0]?.aborted).toBe(true)
    first.resolve('stale')
    await flushPromises()

    expect(state.data.value).toBeNull()
    expect(state.isLoading.value).toBe(true)

    second.resolve('latest')
    await expect(latestRequest).resolves.toBe(true)
    expect(state.data.value).toBe('latest')
    expect(state.isLoading.value).toBe(false)
  })

  it('aborts the active request without recording an AbortError', async () => {
    let requestSignal: AbortSignal | undefined
    const fetcher = vi.fn<(signal: AbortSignal) => Promise<string>>((signal) => {
      requestSignal = signal
      const pending = createAbortableDeferred<string>(signal)
      return pending.promise
    })
    scope = effectScope()
    const state = scope.run(() => useFetch(fetcher, [], { immediate: false }))!

    const request = state.refetch()
    state.abort()
    await expect(request).resolves.toBe(false)

    expect(requestSignal?.aborted).toBe(true)
    expect(state.isLoading.value).toBe(false)
    expect(state.data.value).toBeNull()
    expect(state.error.value).toBeNull()
  })

  it('aborts and ignores requests when their scope is disposed', async () => {
    let requestSignal: AbortSignal | undefined
    scope = effectScope()
    const state = scope.run(() =>
      useFetch((signal) => {
        requestSignal = signal
        return createAbortableDeferred<string>(signal).promise
      }),
    )!

    scope.stop()
    await flushPromises()

    expect(requestSignal?.aborted).toBe(true)
    expect(state.isLoading.value).toBe(false)
    expect(state.data.value).toBeNull()
    expect(state.error.value).toBeNull()
  })

  it('debounces dependency changes and only requests the latest value', async () => {
    vi.useFakeTimers()
    const keyword = ref('')
    const fetcher = vi.fn<(value: string) => Promise<string>>((value) => Promise.resolve(value))
    scope = effectScope()
    const state = scope.run(() =>
      useFetch(() => fetcher(keyword.value), [keyword], { immediate: false, debounce: 300 }),
    )!

    keyword.value = 'a'
    await nextTick()
    await vi.advanceTimersByTimeAsync(100)
    keyword.value = 'ab'
    await nextTick()
    await vi.advanceTimersByTimeAsync(100)
    keyword.value = 'abc'
    await nextTick()

    await vi.advanceTimersByTimeAsync(299)
    expect(fetcher).not.toHaveBeenCalled()
    expect(state.isLoading.value).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    expect(fetcher).toHaveBeenCalledExactlyOnceWith('abc')
    expect(state.data.value).toBe('abc')
    expect(state.isLoading.value).toBe(false)
  })

  it('aborts the active request immediately when a debounced dependency changes', async () => {
    vi.useFakeTimers()
    const keyword = ref('initial')
    let initialSignal: AbortSignal | undefined
    const initial = createDeferred<string>()
    const fetcher = vi
      .fn<(signal: AbortSignal) => Promise<string>>()
      .mockImplementationOnce((signal) => {
        initialSignal = signal
        signal.addEventListener(
          'abort',
          () => initial.reject(new DOMException('The operation was aborted', 'AbortError')),
          { once: true },
        )
        return initial.promise
      })
      .mockResolvedValueOnce('next')
    scope = effectScope()
    const state = scope.run(() =>
      useFetch(
        (signal) => {
          void keyword.value
          return fetcher(signal)
        },
        [keyword],
        { debounce: 300 },
      ),
    )!

    keyword.value = 'next'
    await nextTick()
    expect(initialSignal?.aborted).toBe(true)
    expect(state.isLoading.value).toBe(false)

    await vi.advanceTimersByTimeAsync(300)
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(state.data.value).toBe('next')
  })

  it('cancels a scheduled debounced request when abort is called', async () => {
    vi.useFakeTimers()
    const keyword = ref('')
    const fetcher = vi.fn<() => Promise<string>>().mockResolvedValue('result')
    scope = effectScope()
    const state = scope.run(() =>
      useFetch(fetcher, [keyword], { immediate: false, debounce: 300 }),
    )!

    keyword.value = 'search'
    await nextTick()
    state.abort()
    await vi.advanceTimersByTimeAsync(300)

    expect(fetcher).not.toHaveBeenCalled()
    expect(state.isLoading.value).toBe(false)
  })
})
