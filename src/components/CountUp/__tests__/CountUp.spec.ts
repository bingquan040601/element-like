import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CountUp from '../CountUp.vue'
import type { CountUpExpose } from '../props'

let wrapper: VueWrapper | undefined
let frameId = 0
let frameCallbacks = new Map<number, FrameRequestCallback>()

const advanceFrame = async (timestamp: number) => {
  const callbacks = [...frameCallbacks.values()]
  frameCallbacks.clear()
  callbacks.forEach((callback) => callback(timestamp))
  await nextTick()
}

beforeEach(() => {
  frameId = 0
  frameCallbacks = new Map()
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frameId += 1
    frameCallbacks.set(frameId, callback)
    return frameId
  })
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    frameCallbacks.delete(id)
  })
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('ElLike-CountUp', () => {
  it('formats decimals, grouping, affixes, and a static accessible final value', () => {
    wrapper = mount(CountUp, {
      props: {
        startValue: 12345.6,
        endValue: 12345.6,
        decimals: 2,
        separator: '.',
        decimalSeparator: ',',
        prefix: '€',
        suffix: ' EUR',
        autoplay: false,
      },
    })

    expect(wrapper.find('.el-like-count-up__value').text()).toBe('€12.345,60 EUR')
    expect(wrapper.find('.el-like-count-up__accessible').text()).toBe('€12.345,60 EUR')
    expect(wrapper.find('.el-like-count-up__value').attributes('aria-hidden')).toBe('true')
  })

  it('supports a custom formatter and scoped slot', () => {
    wrapper = mount(CountUp, {
      props: {
        startValue: 20,
        endValue: 80,
        autoplay: false,
        formatter: (value: number) => `${value.toFixed(0)} 分`,
      },
      slots: {
        default: `<template #default="{ formattedValue }"><strong class="metric">{{ formattedValue }}</strong></template>`,
      },
    })

    expect(wrapper.find('.metric').text()).toBe('20 分')
    expect(wrapper.find('.el-like-count-up__accessible').text()).toBe('80 分')
  })

  it('animates with delay and supports pause, resume, and reset', async () => {
    wrapper = mount(CountUp, {
      props: {
        endValue: 100,
        duration: 1000,
        delay: 200,
        easing: 'linear',
        autoplay: false,
      },
    })
    const countUp = wrapper.vm as unknown as CountUpExpose

    countUp.start()
    await advanceFrame(0)
    await advanceFrame(100)
    expect(wrapper.emitted('start')).toBeUndefined()

    await advanceFrame(200)
    expect(wrapper.emitted('start')).toHaveLength(1)
    await advanceFrame(700)
    expect(wrapper.find('.el-like-count-up__value').text()).toBe('50')
    expect(wrapper.find('.el-like-count-up__accessible').text()).toBe('100')

    countUp.pause()
    await nextTick()
    expect(wrapper.classes()).toContain('is-paused')
    expect(frameCallbacks.size).toBe(0)
    expect(wrapper.emitted('pause')).toHaveLength(1)

    countUp.resume()
    await advanceFrame(1700)
    expect(wrapper.find('.el-like-count-up__value').text()).toBe('50')
    await advanceFrame(2200)
    expect(wrapper.find('.el-like-count-up__value').text()).toBe('100')
    expect(wrapper.emitted('resume')).toHaveLength(1)
    expect(wrapper.emitted('finish')?.[0]).toEqual([100])
    expect(wrapper.classes()).toContain('is-finished')

    countUp.reset()
    await nextTick()
    expect(wrapper.find('.el-like-count-up__value').text()).toBe('0')
    expect(wrapper.emitted('reset')).toHaveLength(1)
  })

  it('autoplays and restarts when the target value changes', async () => {
    wrapper = mount(CountUp, {
      props: { endValue: 100, duration: 1000, easing: 'linear' },
    })

    await advanceFrame(0)
    await advanceFrame(500)
    expect(wrapper.find('.el-like-count-up__value').text()).toBe('50')

    await wrapper.setProps({ endValue: 200 })
    await advanceFrame(1000)
    expect(wrapper.find('.el-like-count-up__value').text()).toBe('0')
    await advanceFrame(1500)
    expect(wrapper.find('.el-like-count-up__value').text()).toBe('100')
    await advanceFrame(2000)
    expect(wrapper.find('.el-like-count-up__value').text()).toBe('200')
    const finishEvents = wrapper.emitted('finish')
    expect(finishEvents?.[finishEvents.length - 1]).toEqual([200])
  })

  it('starts on viewport entry and replays after leaving when once is false', async () => {
    let intersectionCallback: IntersectionObserverCallback | undefined
    const observe = vi.fn<(target: Element) => void>()
    const disconnect = vi.fn<() => void>()

    class IntersectionObserverMock {
      constructor(callback: IntersectionObserverCallback) {
        intersectionCallback = callback
      }

      observe = observe
      disconnect = disconnect
      unobserve = vi.fn<(target: Element) => void>()
    }
    vi.stubGlobal('IntersectionObserver', IntersectionObserverMock)

    wrapper = mount(CountUp, {
      props: { endValue: 100, startOnView: true, once: false },
    })
    const notifyIntersection = async (isIntersecting: boolean, intersectionRatio?: number) => {
      intersectionCallback?.(
        [
          {
            isIntersecting,
            intersectionRatio: intersectionRatio ?? (isIntersecting ? 1 : 0),
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      )
      await nextTick()
    }

    expect(observe).toHaveBeenCalledOnce()
    expect(frameCallbacks.size).toBe(0)

    await notifyIntersection(true, 0.1)
    expect(frameCallbacks.size).toBe(0)

    await notifyIntersection(true)
    expect(frameCallbacks.size).toBe(1)
    await advanceFrame(0)
    expect(wrapper.emitted('start')).toHaveLength(1)

    await notifyIntersection(true)
    await advanceFrame(100)
    expect(wrapper.emitted('start')).toHaveLength(1)
    expect(frameCallbacks.size).toBe(1)

    await notifyIntersection(false)
    expect(frameCallbacks.size).toBe(0)
    expect(wrapper.find('.el-like-count-up__value').text()).toBe('0')

    await notifyIntersection(true)
    expect(frameCallbacks.size).toBe(1)
    wrapper.unmount()
    expect(disconnect).toHaveBeenCalled()
  })

  it('finishes immediately when reduced motion is preferred', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    wrapper = mount(CountUp, { props: { endValue: 88, delay: 500 } })
    await nextTick()

    expect(wrapper.find('.el-like-count-up__value').text()).toBe('88')
    expect(wrapper.emitted('start')).toHaveLength(1)
    expect(wrapper.emitted('finish')?.[0]).toEqual([88])
    expect(frameCallbacks.size).toBe(0)
  })
})
