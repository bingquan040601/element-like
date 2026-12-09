import { flushPromises, mount } from '@vue/test-utils'
import type { DOMWrapper, VueWrapper } from '@vue/test-utils'
import { createMemoryHistory } from 'vue-router'
import type { Router } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ElementLike from '@/bundle'
import { createAppRouter } from '@/router'
import { setupAuthTest } from '@/__tests__/helpers/auth'
import AuthView from '../AuthView.vue'

let wrapper: VueWrapper | undefined
let context: ReturnType<typeof setupAuthTest>

const mountAuth = async (): Promise<Router> => {
  const router = createAppRouter(createMemoryHistory())
  await router.push({ name: 'login', query: { redirect: '/button?section=basic' } })
  await router.isReady()
  wrapper = mount(AuthView, {
    global: { plugins: [context.pinia, router, ElementLike] },
  })
  await flushPromises()
  return router
}

const getTab = (label: string): DOMWrapper<Element> | undefined =>
  wrapper?.findAll('[role="tab"]').find((tab) => tab.text() === label)

describe('AuthView', () => {
  beforeEach(() => {
    context = setupAuthTest()
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    vi.restoreAllMocks()
  })

  it('defaults to login and lazily shows registration without route navigation', async () => {
    const router = await mountAuth()
    const initialFullPath = router.currentRoute.value.fullPath
    const pushSpy = vi.spyOn(router, 'push')

    expect(getTab('登录')?.attributes('aria-selected')).toBe('true')
    await vi.waitFor(() => {
      expect(wrapper?.find('input[name="account"]').exists()).toBe(true)
    })
    expect(wrapper?.find('input[name="username"]').exists()).toBe(false)

    await getTab('注册')?.trigger('click')
    await flushPromises()

    expect(getTab('注册')?.attributes('aria-selected')).toBe('true')
    await vi.waitFor(() => {
      expect(wrapper?.find('input[name="username"]').exists()).toBe(true)
    })
    expect(router.currentRoute.value.fullPath).toBe(initialFullPath)
    expect(pushSpy).not.toHaveBeenCalled()
  })

  it('switches back to login within the same page', async () => {
    const router = await mountAuth()
    const initialFullPath = router.currentRoute.value.fullPath

    await getTab('注册')?.trigger('click')
    await flushPromises()
    await vi.waitFor(() => {
      expect(wrapper?.find('input[name="username"]').exists()).toBe(true)
    })

    await getTab('登录')?.trigger('click')
    await flushPromises()

    expect(getTab('登录')?.attributes('aria-selected')).toBe('true')
    await vi.waitFor(() => {
      expect(wrapper?.find('input[name="account"]').exists()).toBe(true)
    })
    expect(router.currentRoute.value.fullPath).toBe(initialFullPath)
  })
})
