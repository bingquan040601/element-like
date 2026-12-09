import { flushPromises, mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { createMemoryHistory } from 'vue-router'
import type { Router } from 'vue-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/http'
import ElementLike from '@/bundle'
import { createAppRouter } from '@/router'
import { mockAuthPayload, setupAuthTest } from '@/__tests__/helpers/auth'
import RegisterForm from '../RegisterForm.vue'

let wrapper: VueWrapper | undefined
let context: ReturnType<typeof setupAuthTest>
let router: Router

const setValue = async (name: string, value: string) => {
  await wrapper?.find(`input[name="${name}"]`).setValue(value)
}

const fillValidForm = async () => {
  await setValue('username', 'huangbingquan')
  await setValue('email', 'TIMMY@EXAMPLE.COM')
  await setValue('nickname', 'Timmy')
  await setValue('new-password', 'password123')
  await setValue('confirm-password', 'password123')
}

const submitValidForm = async () => {
  await fillValidForm()
  await wrapper?.find('form').trigger('submit')
  await flushPromises()
}

describe('RegisterForm', () => {
  beforeEach(async () => {
    context = setupAuthTest()
    router = createAppRouter(createMemoryHistory())
    await router.push({ name: 'login', query: { redirect: '/button' } })
    await router.isReady()
    wrapper = mount(RegisterForm, {
      global: { plugins: [context.pinia, router, ElementLike] },
    })
  })

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    vi.restoreAllMocks()
  })

  it('registers, stores the returned session and follows the redirect', async () => {
    await submitValidForm()

    await vi.waitFor(() => {
      expect(router.currentRoute.value.fullPath).toBe('/button')
    })
    expect(context.api.register).toHaveBeenCalledWith(
      {
        username: 'huangbingquan',
        email: 'timmy@example.com',
        password: 'password123',
        nickname: 'Timmy',
      },
      expect.any(AbortSignal),
    )
    expect(context.authStore.accessToken).toBe('test-token')
  })

  it('maps API field errors to the corresponding inputs', async () => {
    context.api.register.mockRejectedValue(
      new ApiError('邮箱已被注册', { status: 409, code: 'EMAIL_EXISTS' }),
    )

    await submitValidForm()

    expect(wrapper?.text()).toContain('邮箱已被注册')
    expect(router.currentRoute.value.name).toBe('login')
  })

  it('validates the form before calling the API', async () => {
    await setValue('username', '1x')
    await setValue('email', 'invalid')
    await setValue('new-password', 'short')
    await setValue('confirm-password', 'different')

    await wrapper?.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper?.text()).toContain('以字母开头')
    expect(wrapper?.text()).toContain('请输入有效的邮箱地址')
    expect(wrapper?.text()).toContain('两次输入的密码不一致')
    expect(wrapper?.find('input[name="username"]').classes()).toContain('is-shaking')
    expect(wrapper?.find('input[name="email"]').classes()).toContain('is-shaking')
    expect(wrapper?.find('input[name="new-password"]').classes()).toContain('is-shaking')
    expect(wrapper?.find('input[name="confirm-password"]').classes()).toContain('is-shaking')
    expect(wrapper?.find('input[name="nickname"]').classes()).not.toContain('is-shaking')
    expect(context.api.register).not.toHaveBeenCalled()
  })

  it('shows the loading state while registration is pending', async () => {
    let resolveRegister: ((payload: typeof mockAuthPayload) => void) | undefined
    context.api.register.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRegister = resolve
        }),
    )

    await fillValidForm()
    await wrapper?.find('form').trigger('submit')

    const submit = wrapper?.get('button[type="submit"]')
    expect(submit?.attributes('disabled')).toBeDefined()
    expect(submit?.attributes('aria-busy')).toBe('true')
    expect(submit?.text()).toContain('注册中')

    resolveRegister?.(mockAuthPayload)
    await flushPromises()
    expect(submit?.attributes('aria-busy')).toBe('false')
  })

  it('aborts registration and avoids redirecting when unmounted during submission', async () => {
    let registerSignal: AbortSignal | undefined
    context.api.register.mockImplementation(
      (_payload, signal) =>
        new Promise<never>((_, reject) => {
          registerSignal = signal
          signal?.addEventListener(
            'abort',
            () => reject(new DOMException('The operation was aborted', 'AbortError')),
            { once: true },
          )
        }),
    )
    const replaceSpy = vi.spyOn(router, 'replace')

    await fillValidForm()
    await wrapper?.find('form').trigger('submit')
    expect(registerSignal).toBeDefined()

    wrapper?.unmount()
    await flushPromises()

    expect(registerSignal?.aborted).toBe(true)
    expect(replaceSpy).not.toHaveBeenCalled()
    expect(context.authStore.isAuthenticated).toBe(false)
  })
})
