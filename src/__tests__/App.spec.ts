import { nextTick } from 'vue'
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { createMemoryHistory } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App.vue'
import SiteComponents from '../site'
import { createAppRouter } from '../router'
import { setupAuthTest } from './helpers/auth'

let wrapper: VueWrapper | undefined
let context: ReturnType<typeof setupAuthTest>

const mountApp = async (path: string, realTransition = false) => {
  const router = createAppRouter(createMemoryHistory())
  await router.push(path)
  await router.isReady()

  wrapper = mount(App, {
    global: {
      plugins: [context.pinia, router, SiteComponents],
      stubs: { transition: !realTransition },
    },
  })
  return router
}

describe('App', () => {
  beforeEach(() => {
    context = setupAuthTest()
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    vi.restoreAllMocks()
  })

  it('renders navigation and the user menu for an authenticated user', async () => {
    await context.login()
    await mountApp('/icon')

    expect(wrapper?.text()).toContain('Button')
    expect(wrapper?.text()).toContain('Icon')
    await vi.waitFor(() => {
      expect(wrapper?.find('.user-menu__trigger').exists()).toBe(true)
    })
    expect(wrapper?.find('.user-menu__name').text()).toBe('Timmy')
  })

  it('renders every Icon demo with the site-specific icon subset', async () => {
    await context.login()
    await mountApp('/icon')

    await vi.waitFor(() => {
      const iconItems = wrapper!.findAll('.icon-item')
      expect(iconItems.length).toBeGreaterThan(0)
      for (const item of iconItems) {
        expect(item.find('svg').exists()).toBe(true)
      }
    })
  })

  it('uses the blank layout without navigation on the login page', async () => {
    await mountApp('/login')

    expect(wrapper?.find('.app-header').exists()).toBe(false)
    expect(wrapper?.find('.auth-card h1').text()).toBe('欢迎回来')
  })

  it('opens component documentation in a new tab and renders its Markdown', async () => {
    await context.login()
    const router = await mountApp('/button')

    const documentationLink = wrapper!.get('.app-doc-button')
    expect(documentationLink.text()).toContain('预览使用文档')
    expect(documentationLink.attributes('href')).toBe('/docs/Button')
    expect(documentationLink.attributes('target')).toBe('_blank')
    expect(documentationLink.attributes('rel')).toBe('noopener noreferrer')

    await router.push('/docs/Button')
    await vi.waitFor(() => {
      expect(wrapper!.get('.markdown-body h1').text()).toBe('Button 按钮')
    })
    expect(wrapper!.find('.markdown-body pre code').exists()).toBe(true)
    expect(wrapper!.find('.markdown-body pre code.hljs.language-vue').exists()).toBe(true)
    expect(wrapper!.find('.markdown-body pre code .hljs-name').exists()).toBe(true)
    expect(wrapper!.find('.markdown-body table').exists()).toBe(true)
    expect(wrapper!.find('.app-header').exists()).toBe(false)
    expect(wrapper!.find('.app-doc-button').exists()).toBe(false)
  })

  it('switches component documents through desktop and mobile navigation', async () => {
    await context.login()
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    const router = await mountApp('/docs/Button')

    await vi.waitFor(() => {
      expect(wrapper!.get('.markdown-body h1').text()).toBe('Button 按钮')
    })
    expect(wrapper!.findAll('.component-doc__sidebar-link').length).toBeGreaterThan(1)
    expect(
      wrapper!.get('.component-doc__sidebar a[href="/docs/Button"]').attributes('aria-current'),
    ).toBe('page')

    await wrapper!.get('.component-doc__sidebar a[href="/docs/Table"]').trigger('click')
    await vi.waitFor(() => {
      expect(wrapper!.get('.markdown-body h1').text()).toBe('Table 数据表格')
    })
    expect(router.currentRoute.value.params.componentName).toBe('Table')
    expect(scrollTo).toHaveBeenCalled()

    await wrapper!.get('.component-doc__mobile-select').setValue('Dialog')
    await vi.waitFor(() => {
      expect(wrapper!.get('.markdown-body h1').text()).toBe('Dialog 对话框')
    })
    expect(router.currentRoute.value.params.componentName).toBe('Dialog')
    expect(wrapper!.find('.app-header').exists()).toBe(false)
  })

  it('updates overflow indicators and scrolls horizontally with the mouse wheel', async () => {
    await context.login()
    await mountApp('/icon')

    const nav = wrapper!.find('.app-nav')
    Object.defineProperties(nav.element, {
      scrollWidth: { value: 400, configurable: true },
      clientWidth: { value: 200, configurable: true },
      scrollLeft: { value: 0, writable: true, configurable: true },
    })
    await nav.trigger('scroll')

    const container = wrapper!.find('.app-header__nav')
    expect(container.classes()).not.toContain('is-scrollable-left')
    expect(container.classes()).toContain('is-scrollable-right')

    const wheel = new WheelEvent('wheel', { deltaY: 100, cancelable: true })
    nav.element.dispatchEvent(wheel)
    await nextTick()
    expect(nav.element.scrollLeft).toBe(100)
    expect(wheel.defaultPrevented).toBe(true)
    expect(container.classes()).toContain('is-scrollable-left')
    expect(container.classes()).toContain('is-scrollable-right')

    nav.element.scrollLeft = 200
    await nav.trigger('scroll')
    expect(container.classes()).toContain('is-scrollable-left')
    expect(container.classes()).not.toContain('is-scrollable-right')

    const endWheel = new WheelEvent('wheel', { deltaY: 100, cancelable: true })
    nav.element.dispatchEvent(endWheel)
    expect(endWheel.defaultPrevented).toBe(false)
  })

  it('overlaps the leaving and entering pages during route changes', async () => {
    await context.login()
    const router = await mountApp('/icon', true)

    await router.push('/button')
    await nextTick()

    expect(wrapper?.get('.app-page.el-like-fade-up-leave-active').text()).toContain('Icon')
    expect(wrapper?.get('.app-page.el-like-fade-up-enter-active').text()).toContain('Button')
    expect(wrapper?.findAll('.app-page')).toHaveLength(2)
  })

  it('reveals the active navigation item after route changes', async () => {
    await context.login()
    const router = await mountApp('/icon')

    const nav = wrapper!.find('.app-nav').element
    const scrollTo = vi.fn<(options: ScrollToOptions) => void>()
    Object.defineProperties(nav, {
      scrollWidth: { value: 500, configurable: true },
      clientWidth: { value: 200, configurable: true },
      scrollLeft: { value: 0, writable: true, configurable: true },
      scrollTo: { value: scrollTo, configurable: true },
    })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this === nav) return { left: 0, right: 200 } as DOMRect
      if (this.classList.contains('router-link-active')) {
        return { left: 240, right: 320 } as DOMRect
      }
      return { left: 0, right: 0 } as DOMRect
    })

    await router.push('/color')
    await nextTick()
    await nextTick()

    expect(scrollTo).toHaveBeenCalledWith({ left: 132, behavior: 'smooth' })
  })
})
