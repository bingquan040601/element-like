import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import StaggerList from '../StaggerList.vue'

const cards = [
  { id: 1, title: '第一张卡片' },
  { id: 2, title: '第二张卡片' },
  { id: 3, title: '第三张卡片' },
]

const mountList = (props: Record<string, unknown> = {}) =>
  mount(StaggerList, {
    props: { items: cards, itemKey: 'id', ...props },
    slots: {
      default: `<template #default="{ item, index }">
        <article class="demo-card">{{ index }} - {{ item.title }}</article>
      </template>`,
    },
  })

const getRoot = (wrapper: ReturnType<typeof mountList>) => wrapper.get('.el-like-stagger-list')

describe('ElLike-StaggerList', () => {
  it('renders a semantic list and exposes item data through the scoped slot', () => {
    const wrapper = mountList()
    const items = wrapper.findAll('.el-like-stagger-list__item')

    expect(getRoot(wrapper).element.tagName).toBe('UL')
    expect(items).toHaveLength(3)
    expect(items.every((item) => item.element.tagName === 'LI')).toBe(true)
    expect(wrapper.findAll('.demo-card').map((card) => card.text())).toEqual([
      '0 - 第一张卡片',
      '1 - 第二张卡片',
      '2 - 第三张卡片',
    ])
  })

  it('delays each item by 50ms more than the previous one by default', () => {
    const wrapper = mountList()
    const items = wrapper.findAll('.el-like-stagger-list__item')

    expect(
      items.map((item) =>
        (item.element as HTMLElement).style.getPropertyValue('--el-stagger-list-item-delay'),
      ),
    ).toEqual(['50ms', '100ms', '150ms'])
    expect(
      (getRoot(wrapper).element as HTMLElement).style.getPropertyValue(
        '--el-stagger-list-duration',
      ),
    ).toBe('360ms')
    expect(
      (getRoot(wrapper).element as HTMLElement).style.getPropertyValue(
        '--el-stagger-list-distance',
      ),
    ).toBe('12px')
  })

  it('supports custom timing, distance, and tags', () => {
    const wrapper = mountList({
      tag: 'div',
      itemTag: 'section',
      delay: 20,
      interval: 80,
      duration: 420,
      distance: -16,
    })
    const items = wrapper.findAll('.el-like-stagger-list__item')

    expect(getRoot(wrapper).element.tagName).toBe('DIV')
    expect(items.every((item) => item.element.tagName === 'SECTION')).toBe(true)
    expect(
      items.map((item) =>
        (item.element as HTMLElement).style.getPropertyValue('--el-stagger-list-item-delay'),
      ),
    ).toEqual(['20ms', '100ms', '180ms'])
    expect(
      (getRoot(wrapper).element as HTMLElement).style.getPropertyValue(
        '--el-stagger-list-duration',
      ),
    ).toBe('420ms')
    expect(
      (getRoot(wrapper).element as HTMLElement).style.getPropertyValue(
        '--el-stagger-list-distance',
      ),
    ).toBe('-16px')
  })

  it('normalizes invalid timing values', () => {
    const wrapper = mountList({ delay: -20, interval: Number.NaN, duration: -1 })

    expect(
      wrapper
        .findAll('.el-like-stagger-list__item')
        .map((item) =>
          (item.element as HTMLElement).style.getPropertyValue('--el-stagger-list-item-delay'),
        ),
    ).toEqual(['0ms', '0ms', '0ms'])
    expect(
      (getRoot(wrapper).element as HTMLElement).style.getPropertyValue(
        '--el-stagger-list-duration',
      ),
    ).toBe('0ms')
  })

  it('preserves item elements across reordering when a key resolver is provided', async () => {
    const wrapper = mount(StaggerList, {
      props: {
        items: cards,
        itemKey: (item: unknown) => (item as (typeof cards)[number]).id,
      },
      slots: {
        default: `<template #default="{ item }"><article class="demo-card">{{ item.title }}</article></template>`,
      },
    })
    const originalSecondItem = wrapper.findAll('.demo-card')[1]?.element

    await wrapper.setProps({ items: [cards[2], cards[0], cards[1]] })

    const reorderedCards = wrapper.findAll('.demo-card')
    expect(reorderedCards.map((card) => card.text())).toEqual([
      '第三张卡片',
      '第一张卡片',
      '第二张卡片',
    ])
    expect(reorderedCards[2]?.element).toBe(originalSecondItem)
  })
})
