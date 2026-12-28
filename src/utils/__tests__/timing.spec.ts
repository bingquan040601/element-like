import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { debounce, throttle } from '../index'

describe('timing utils', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('debounces calls with the latest arguments and restarts the delay', () => {
    const callback = vi.fn<(value: string) => void>()
    const run = debounce(callback, 100)

    run('first')
    vi.advanceTimersByTime(80)
    run('second')
    vi.advanceTimersByTime(99)
    expect(callback).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(callback).toHaveBeenCalledExactlyOnceWith('second')
  })

  it('cancels or flushes a pending debounced call', () => {
    const callback = vi.fn<(value: string) => void>()
    const run = debounce(callback, 100)

    run('cancelled')
    run.cancel()
    vi.advanceTimersByTime(100)
    expect(callback).not.toHaveBeenCalled()

    run('flushed')
    run.flush()
    run.flush()
    expect(callback).toHaveBeenCalledOnce()
    expect(callback).toHaveBeenCalledWith('flushed')
    vi.advanceTimersByTime(100)
    expect(callback).toHaveBeenCalledOnce()
  })

  it('throttles with leading and latest trailing calls', () => {
    const callback = vi.fn<(value: string) => void>()
    const run = throttle(callback, 100)

    run('leading')
    run('middle')
    run('trailing')
    expect(callback).toHaveBeenCalledOnce()
    expect(callback).toHaveBeenLastCalledWith('leading')

    vi.advanceTimersByTime(99)
    expect(callback).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(1)
    expect(callback).toHaveBeenCalledTimes(2)
    expect(callback).toHaveBeenLastCalledWith('trailing')

    vi.advanceTimersByTime(100)
    run('next window')
    expect(callback).toHaveBeenCalledTimes(3)
    expect(callback).toHaveBeenLastCalledWith('next window')
  })

  it('cancels or flushes only the pending trailing throttled call', () => {
    const callback = vi.fn<(value: string) => void>()
    const run = throttle(callback, 100)

    run('leading')
    run('cancelled')
    run.cancel()
    vi.advanceTimersByTime(100)
    expect(callback).toHaveBeenCalledOnce()

    run('new leading')
    run('flushed')
    run.flush()
    expect(callback).toHaveBeenCalledTimes(3)
    expect(callback).toHaveBeenLastCalledWith('flushed')
    vi.advanceTimersByTime(100)
    expect(callback).toHaveBeenCalledTimes(3)
  })
})
