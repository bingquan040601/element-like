import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Input from '../Input.vue'

describe('ElLike-Input', () => {
  it('uses a persistent associated label instead of a placeholder', () => {
    const wrapper = mount(Input, {
      props: { label: '用户名', placeholder: '请输入用户名' },
    })
    const input = wrapper.get('input')
    const label = wrapper.get('label')

    expect(label.text()).toBe('用户名')
    expect(label.attributes('for')).toBe(input.attributes('id'))
    expect(wrapper.classes()).not.toContain('is-floating')
    expect(input.attributes('placeholder')).toBeUndefined()
  })

  it('floats while focused and remains floated with a value', async () => {
    const wrapper = mount(Input, {
      props: { label: '用户名', placeholder: '请输入用户名' },
    })
    const input = wrapper.get('input')

    await input.trigger('focus')
    expect(wrapper.classes()).toContain('is-focused')
    expect(wrapper.classes()).toContain('is-floating')
    expect(input.attributes('placeholder')).toBe('请输入用户名')

    await input.setValue('Vue')
    await wrapper.setProps({ modelValue: 'Vue' })
    await input.trigger('blur')

    expect(wrapper.emitted('update:modelValue')).toEqual([['Vue']])
    expect(wrapper.emitted('input')).toEqual([['Vue']])
    expect(wrapper.classes()).not.toContain('is-focused')
    expect(wrapper.classes()).toContain('is-floating')
    expect(wrapper.get('label').isVisible()).toBe(true)
  })

  it('reacts to initial values and external model updates', async () => {
    const wrapper = mount(Input, {
      props: { label: '昵称', modelValue: '已有内容' },
    })

    expect(wrapper.classes()).toContain('is-floating')

    await wrapper.setProps({ modelValue: '' })
    expect(wrapper.classes()).not.toContain('is-floating')

    await wrapper.setProps({ modelValue: '重新填写' })
    expect(wrapper.classes()).toContain('is-floating')
  })

  it('synchronizes browser-autofill values on change and blur', async () => {
    const changeWrapper = mount(Input, { props: { label: '邮箱' } })
    const changeInput = changeWrapper.get('input')
    changeInput.element.value = 'change@example.com'
    await changeInput.trigger('change')
    await changeInput.trigger('blur')

    expect(changeWrapper.emitted('update:modelValue')).toEqual([['change@example.com']])

    const blurWrapper = mount(Input, { props: { label: '邮箱' } })
    const blurInput = blurWrapper.get('input')
    blurInput.element.value = 'blur@example.com'
    await blurInput.trigger('blur')

    expect(blurWrapper.emitted('update:modelValue')).toEqual([['blur@example.com']])
  })

  it('keeps the placeholder available for an input without a label', () => {
    const wrapper = mount(Input, {
      props: { placeholder: '搜索关键词' },
      attrs: { 'aria-label': '搜索' },
    })

    expect(wrapper.find('label').exists()).toBe(false)
    expect(wrapper.get('input').attributes('placeholder')).toBe('搜索关键词')
    expect(wrapper.get('input').attributes('aria-label')).toBe('搜索')
  })

  it('forwards native attributes and separates root and input classes', () => {
    const wrapper = mount(Input, {
      props: {
        id: 'login-password',
        label: '密码',
        type: 'password',
        name: 'password',
        autocomplete: 'current-password',
        maxlength: 72,
        inputClass: 'auth-input',
        required: true,
        disabled: true,
        readonly: true,
        invalid: true,
      },
      attrs: {
        class: 'form-field',
        style: 'width: 320px',
        'aria-describedby': 'password-error',
      },
    })
    const input = wrapper.get('input')

    expect(wrapper.classes()).toContain('form-field')
    expect(wrapper.attributes('style')).toContain('width: 320px')
    expect(input.classes()).toContain('auth-input')
    expect(input.classes()).not.toContain('form-field')
    expect(input.attributes()).toMatchObject({
      id: 'login-password',
      name: 'password',
      type: 'password',
      autocomplete: 'current-password',
      maxlength: '72',
      'aria-describedby': 'password-error',
      'aria-invalid': 'true',
    })
    expect(input.attributes('disabled')).toBeDefined()
    expect(input.attributes('readonly')).toBeDefined()
    expect(input.attributes('required')).toBeDefined()
    expect(wrapper.get('label').attributes('for')).toBe('login-password')
  })

  it('emits change with the current value and forwards focus events', async () => {
    const wrapper = mount(Input, { props: { label: '邮箱' } })
    const input = wrapper.get('input')

    input.element.value = 'vue@example.com'
    await input.trigger('change')
    await input.trigger('focus')
    await input.trigger('blur')

    expect(wrapper.emitted('change')).toEqual([['vue@example.com']])
    expect(wrapper.emitted('focus')).toHaveLength(1)
    expect(wrapper.emitted('blur')).toHaveLength(1)
  })
})
