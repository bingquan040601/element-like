import { h, nextTick } from 'vue'
import type { VNode } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import TabPane from '../../TabPane/TabPane.vue'
import Tabs from '../Tabs.vue'
import type { TabName } from '../props'

interface PaneOptions {
  label?: string
  disabled?: boolean
  labelSlot?: () => VNode
}

const createPane = (name: TabName, options: PaneOptions = {}) =>
  h(
    TabPane,
    { name, label: options.label, disabled: options.disabled },
    {
      default: () => h('p', `${name} 的内容`),
      ...(options.labelSlot ? { label: options.labelSlot } : {}),
    },
  )

const mountTabs = async (
  props: { modelValue?: TabName; animated?: boolean } = {},
  items: VNode[] = [createPane('a', { label: '面板 A' }), createPane('b', { label: '面板 B' })],
  attachTo?: HTMLElement,
  realTransition = false,
) => {
  const wrapper = mount(Tabs, {
    props,
    slots: { default: () => items },
    attachTo,
    global: { stubs: { transition: !realTransition } },
  })
  await nextTick()
  return wrapper
}

const getTabs = (wrapper: Awaited<ReturnType<typeof mountTabs>>) =>
  wrapper.findAll<HTMLButtonElement>('.el-like-tabs__tab')

describe('ElLike-Tabs', () => {
  it('renders registered labels and activates modelValue with linked ARIA attributes', async () => {
    const wrapper = await mountTabs({ modelValue: 'b' })
    const tabs = getTabs(wrapper)
    const activePanel = wrapper.get('[role="tabpanel"]')

    expect(tabs.map((tab) => tab.text())).toEqual(['面板 A', '面板 B'])
    expect(tabs.map((tab) => tab.attributes('aria-selected'))).toEqual(['false', 'true'])
    expect(tabs.map((tab) => tab.attributes('tabindex'))).toEqual(['-1', '0'])
    expect(activePanel.text()).toBe('b 的内容')
    expect(activePanel.attributes('id')).toBe(tabs[1]?.attributes('aria-controls'))
    expect(activePanel.attributes('aria-labelledby')).toBe(tabs[1]?.attributes('id'))
  })

  it('selects the first enabled pane by default and falls back to name for its label', async () => {
    const wrapper = await mountTabs({}, [
      createPane('disabled', { disabled: true }),
      createPane('first'),
    ])

    expect(getTabs(wrapper)[0]?.attributes('aria-selected')).toBe('false')
    expect(getTabs(wrapper)[1]?.attributes('aria-selected')).toBe('true')
    expect(getTabs(wrapper)[1]?.text()).toBe('first')
    expect(wrapper.get('[role="tabpanel"]').text()).toBe('first 的内容')
  })

  it('emits v-model and change once when selecting another pane', async () => {
    const wrapper = await mountTabs({ modelValue: 'a' })

    await getTabs(wrapper)[1]?.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['b']])
    expect(wrapper.emitted('change')).toEqual([['b']])
    expect(wrapper.emitted('tab-click')).toHaveLength(1)
    expect(getTabs(wrapper)[1]?.attributes('aria-selected')).toBe('true')

    await getTabs(wrapper)[1]?.trigger('click')
    expect(wrapper.emitted('change')).toHaveLength(1)
    expect(wrapper.emitted('tab-click')).toHaveLength(2)
  })

  it('does not activate a disabled pane', async () => {
    const wrapper = await mountTabs({ modelValue: 'a' }, [
      createPane('a'),
      createPane('b', { disabled: true }),
    ])
    const disabledTab = getTabs(wrapper)[1]

    expect(disabledTab?.attributes('disabled')).toBeDefined()
    await disabledTab?.trigger('click')
    expect(wrapper.emitted()).toEqual({})
    expect(getTabs(wrapper)[0]?.attributes('aria-selected')).toBe('true')
  })

  it('overlaps the leaving and entering panels instead of rendering an empty gap', async () => {
    const wrapper = await mountTabs({ modelValue: 'a' }, undefined, undefined, true)

    await getTabs(wrapper)[1]?.trigger('click')

    expect(wrapper.get('.el-like-fade-up-leave-active').text()).toBe('a 的内容')
    expect(wrapper.get('.el-like-fade-up-enter-active').text()).toBe('b 的内容')
    expect(wrapper.findAll('.el-like-tab-pane')).toHaveLength(2)
  })

  it('switches immediately without transition classes when animated is false', async () => {
    const wrapper = await mountTabs(
      { modelValue: 'a', animated: false },
      undefined,
      undefined,
      true,
    )

    await getTabs(wrapper)[1]?.trigger('click')

    expect(wrapper.findAll('.el-like-tab-pane')).toHaveLength(1)
    expect(wrapper.find('.el-like-fade-up-enter-active').exists()).toBe(false)
    expect(wrapper.find('.el-like-fade-up-leave-active').exists()).toBe(false)
    expect(wrapper.get('[role="tabpanel"]').text()).toBe('b 的内容')
  })

  it('supports external model updates and custom label slots', async () => {
    const wrapper = await mountTabs({ modelValue: 'a' }, [
      createPane('a'),
      createPane('b', { labelSlot: () => h('strong', '自定义标签') }),
    ])

    expect(getTabs(wrapper)[1]?.find('strong').text()).toBe('自定义标签')
    await wrapper.setProps({ modelValue: 'b' })
    expect(getTabs(wrapper)[1]?.attributes('aria-selected')).toBe('true')
    expect(wrapper.get('[role="tabpanel"]').text()).toBe('b 的内容')
  })

  it('skips disabled panes and supports Arrow, Home and End keyboard navigation', async () => {
    const host = document.createElement('div')
    document.body.appendChild(host)
    const wrapper = await mountTabs({ modelValue: 'a' }, [
      createPane('a'),
      createPane('b', { disabled: true }),
      createPane('c'),
      createPane('d'),
    ], host)

    await getTabs(wrapper)[0]?.trigger('keydown', { key: 'ArrowRight' })
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['c'])
    expect(document.activeElement).toBe(getTabs(wrapper)[2]?.element)

    await getTabs(wrapper)[2]?.trigger('keydown', { key: 'End' })
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual(['d'])

    await getTabs(wrapper)[3]?.trigger('keydown', { key: 'Home' })
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.[2]).toEqual(['a'])

    await getTabs(wrapper)[0]?.trigger('keydown', { key: 'ArrowLeft' })
    await nextTick()
    expect(wrapper.emitted('update:modelValue')?.[3]).toEqual(['d'])

    wrapper.unmount()
    host.remove()
  })
})
