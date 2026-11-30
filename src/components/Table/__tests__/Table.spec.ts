import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { computed, defineComponent, h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Table from '../Table.vue'
import type { TableColumn, TableExpose, TableProps, TableRowSelection } from '../props'

interface User {
  key: string
  name: string
  age: number
  city: string
  profile?: { score: number }
  children?: User[]
}

const data: User[] = [
  { key: '1', name: '张三', age: 28, city: '杭州', profile: { score: 86 } },
  { key: '2', name: '李四', age: 34, city: '上海', profile: { score: 92 } },
  { key: '3', name: '王五', age: 22, city: '杭州', profile: { score: 78 } },
]

const columns: TableColumn<User>[] = [
  { title: '姓名', dataIndex: 'name', fixed: 'left', width: 120 },
  { title: '年龄', dataIndex: 'age', sorter: true, align: 'right' },
  { title: '城市', dataIndex: 'city' },
  { title: '评分', dataIndex: 'profile.score' },
]

const wrappers: VueWrapper[] = []
const mountTable = (props: Partial<TableProps<User>> = {}, slots: Record<string, unknown> = {}) => {
  const wrapper = mount(Table<User>, {
    props: { columns, data, ...props },
    slots,
  })
  wrappers.push(wrapper)
  return wrapper
}

const bodyRows = (wrapper: VueWrapper) => wrapper.findAll('tbody .el-like-table__row')
const firstCellTexts = (wrapper: VueWrapper) =>
  bodyRows(wrapper).map((row) => row.findAll('td')[0]?.text() ?? '')
const clickElement = async (element: Element | null | undefined) => {
  expect(element).toBeDefined()
  element?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await nextTick()
}

const filterDropdown = () => document.querySelector('.el-like-table__filter-dropdown')
const last = <Value>(values: Value[] | undefined) => values?.[values.length - 1]

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('ElLike-Table', () => {
  it('renders nested data, placeholders and custom cell/header slots', () => {
    const wrapper = mountTable(
      { placeholder: '--', data: [{ ...data[0]!, name: '' }] },
      {
        'cell-name': ({ value }: { value: string }) =>
          h('strong', { class: 'custom-name' }, value || '匿名'),
        'header-city': () => h('span', { class: 'custom-header' }, '所在地'),
      },
    )

    expect(wrapper.find('.custom-name').text()).toBe('匿名')
    expect(wrapper.find('.custom-header').text()).toBe('所在地')
    expect(wrapper.text()).toContain('86')
    const emptyWrapper = mountTable({ data: [] })
    expect(emptyWrapper.find('.el-like-table__empty').text()).toBe('暂无数据')
  })

  it('renders grouped headers with calculated spans', () => {
    const wrapper = mountTable({
      columns: [
        { title: '姓名', dataIndex: 'name' },
        {
          title: '详细信息',
          children: [
            { title: '年龄', dataIndex: 'age' },
            {
              title: '位置',
              children: [{ title: '城市', dataIndex: 'city' }],
            },
          ],
        },
      ],
    })

    const headerRows = wrapper.findAll('thead tr')
    expect(headerRows).toHaveLength(3)
    const firstCells = headerRows[0]?.findAll('th') ?? []
    expect(firstCells[0]?.attributes('rowspan')).toBe('3')
    expect(firstCells[1]?.attributes('colspan')).toBe('2')
    expect(headerRows[2]?.text()).toContain('城市')
  })

  it('maps appearance props and loading state', () => {
    const wrapper = mountTable({
      borderCell: true,
      stripe: true,
      hover: false,
      size: 'small',
      loading: { text: '正在加载数据' },
    })

    expect(wrapper.classes()).toEqual(
      expect.arrayContaining([
        'el-like-table--small',
        'is-border-cell',
        'is-striped',
        'is-loading',
      ]),
    )
    expect(wrapper.classes()).not.toContain('is-hoverable')
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.find('.el-like-table__loading').text()).toBe('正在加载数据')
  })

  it('sorts locally without mutating source data and cycles three states', async () => {
    const source = data.map((item) => ({ ...item }))
    const sortableColumns: TableColumn<User>[] = [
      { title: '姓名', dataIndex: 'name' },
      { title: '年龄', dataIndex: 'age', sorter: (a, b) => a.age - b.age },
    ]
    const wrapper = mountTable({ columns: sortableColumns, data: source })
    const sortButton = wrapper.find('.el-like-table__sort-button')

    await sortButton.trigger('click')
    expect(firstCellTexts(wrapper)).toEqual(['王五', '张三', '李四'])
    expect(wrapper.emitted('sort-change')?.[0]?.[0]).toEqual([
      expect.objectContaining({ field: 'age', direction: 'ascend' }),
    ])

    await sortButton.trigger('click')
    expect(firstCellTexts(wrapper)).toEqual(['李四', '张三', '王五'])
    await sortButton.trigger('click')
    expect(firstCellTexts(wrapper)).toEqual(['张三', '李四', '王五'])
    expect(source.map((item) => item.age)).toEqual([28, 34, 22])
    expect(wrapper.emitted('change')?.map((args) => args[3])).toEqual([
      expect.objectContaining({ action: 'sort' }),
      expect.objectContaining({ action: 'sort' }),
      expect.objectContaining({ action: 'sort' }),
    ])
  })

  it('supports default sorting and server-side sorter callbacks', async () => {
    const defaultWrapper = mountTable({
      columns: [
        { title: '姓名', dataIndex: 'name' },
        {
          title: '年龄',
          dataIndex: 'age',
          sorter: { compare: (a, b) => a.age - b.age },
          defaultSortOrder: 'descend',
        },
      ],
    })
    expect(firstCellTexts(defaultWrapper)).toEqual(['李四', '张三', '王五'])

    const serverWrapper = mountTable({
      columns: [
        { title: '姓名', dataIndex: 'name' },
        { title: '年龄', dataIndex: 'age', sorter: true },
      ],
    })
    await serverWrapper.find('.el-like-table__sort-button').trigger('click')
    expect(firstCellTexts(serverWrapper)).toEqual(['张三', '李四', '王五'])
    expect(serverWrapper.emitted('change')?.[0]?.[1]).toEqual(
      expect.objectContaining({ field: 'age', direction: 'ascend' }),
    )
  })

  it('combines multiple sorters by priority', async () => {
    const wrapper = mountTable({
      columns: [
        { title: '姓名', dataIndex: 'name' },
        {
          title: '城市',
          dataIndex: 'city',
          sorter: { compare: (a, b) => a.city.localeCompare(b.city), multiple: 1 },
        },
        {
          title: '年龄',
          dataIndex: 'age',
          sorter: { compare: (a, b) => a.age - b.age, multiple: 2 },
        },
      ],
    })
    const buttons = wrapper.findAll('.el-like-table__sort-button')
    await buttons[0]?.trigger('click')
    await buttons[1]?.trigger('click')

    expect(firstCellTexts(wrapper)).toEqual(['王五', '张三', '李四'])
    expect(wrapper.emitted('sort-change')?.[1]?.[0]).toHaveLength(2)
  })

  it('keeps controlled sortOrder unchanged and emits the requested order', async () => {
    const controlledColumns: TableColumn<User>[] = [
      { title: '姓名', dataIndex: 'name' },
      { title: '年龄', dataIndex: 'age', sorter: (a, b) => a.age - b.age, sortOrder: 'ascend' },
    ]
    const wrapper = mountTable({ columns: controlledColumns })
    const button = wrapper.find('.el-like-table__sort-button')

    await button.trigger('click')
    expect(firstCellTexts(wrapper)).toEqual(['王五', '张三', '李四'])
    expect(wrapper.emitted('sort-change')?.[0]?.[0]).toEqual([
      expect.objectContaining({ direction: 'descend' }),
    ])
    expect(wrapper.find('th[aria-sort="ascending"]').exists()).toBe(true)
  })

  it('filters rows through the popup and emits filter metadata', async () => {
    const filterColumns: TableColumn<User>[] = [
      { title: '姓名', dataIndex: 'name' },
      {
        title: '城市',
        dataIndex: 'city',
        filters: [
          { text: '杭州', value: '杭州' },
          { text: '上海', value: '上海' },
        ],
      },
    ]
    const wrapper = mountTable({ columns: filterColumns })
    await wrapper.find('.el-like-table__filter-trigger').trigger('click')
    const dropdown = filterDropdown()
    expect(dropdown).not.toBeNull()

    const checkbox = dropdown?.querySelector('input') as HTMLInputElement
    checkbox.checked = true
    checkbox.dispatchEvent(new Event('change', { bubbles: true }))
    await nextTick()
    const confirm = Array.from(dropdown?.querySelectorAll('button') ?? []).find(
      (button) => button.textContent === '确定',
    )
    await clickElement(confirm)

    expect(bodyRows(wrapper)).toHaveLength(2)
    expect(wrapper.emitted('filter-change')?.[0]?.[0]).toEqual({ city: ['杭州'] })
    expect(wrapper.emitted('change')?.[0]?.[3]).toEqual(
      expect.objectContaining({ action: 'filter', currentAllData: [data[0], data[2]] }),
    )
    expect(filterDropdown()).toBeNull()
  })

  it('uses custom filter predicates and single-choice filters', async () => {
    const wrapper = mountTable({
      columns: [
        {
          title: '年龄',
          dataIndex: 'age',
          filterMultiple: false,
          filters: [{ text: '30 岁以上', value: 'senior' }],
          onFilter: (value, record) => value === 'senior' && record.age >= 30,
        },
      ],
    })
    await wrapper.find('.el-like-table__filter-trigger').trigger('click')
    const radio = filterDropdown()?.querySelector('input[type="radio"]') as HTMLInputElement
    radio.checked = true
    radio.dispatchEvent(new Event('change', { bubbles: true }))
    await nextTick()
    const confirm = Array.from(filterDropdown()?.querySelectorAll('button') ?? []).find(
      (button) => button.textContent === '确定',
    )
    await clickElement(confirm)

    expect(bodyRows(wrapper)).toHaveLength(1)
    expect(wrapper.text()).toContain('34')
  })

  it('paginates processed data and changes page size', async () => {
    const wrapper = mountTable({
      pagination: { defaultPageSize: 2, showTotal: true, sizeCanChange: true },
    })
    expect(bodyRows(wrapper)).toHaveLength(2)
    expect(wrapper.find('.el-like-table__pagination-total').text()).toBe('共 3 条')

    const pages = wrapper.findAll('.el-like-pager__page')
    await pages[1]?.trigger('click')
    expect(bodyRows(wrapper)).toHaveLength(1)
    expect(wrapper.text()).toContain('王五')
    expect(wrapper.emitted('page-change')?.[0]).toEqual([2, 2])

    await wrapper.find('.el-like-table__page-size').setValue('10')
    expect(wrapper.emitted('page-size-change')?.[0]).toEqual([10, 1])
    expect(bodyRows(wrapper)).toHaveLength(3)
  })

  it('keeps previous and next controls in simple pagination mode', async () => {
    const wrapper = mountTable({ pagination: { defaultPageSize: 2, simple: true } })
    expect(wrapper.find('.el-like-pager').exists()).toBe(false)
    expect(wrapper.find('.el-like-table__simple-page').text()).toBe('1 / 2')

    await wrapper.find('button[aria-label="下一页"]').trigger('click')
    expect(wrapper.find('.el-like-table__simple-page').text()).toBe('2 / 2')
    expect(firstCellTexts(wrapper)).toEqual(['王五'])
  })

  it('supports remote totals with a single server-provided page', () => {
    const wrapper = mountTable({
      data: [data[1]!],
      pagination: { current: 2, pageSize: 1, total: 3 },
    })

    expect(bodyRows(wrapper)).toHaveLength(1)
    expect(wrapper.text()).toContain('李四')
    expect(wrapper.find('.el-like-pager .is-active').text()).toBe('2')
  })

  it('selects rows and the current page while respecting disabled checkboxes', async () => {
    const rowSelection: TableRowSelection<User> = {
      checkCrossPage: true,
      checkboxProps: (record) => ({ disabled: record.key === '3' }),
    }
    const wrapper = mountTable({ rowSelection })
    const inputs = wrapper.findAll('tbody input[type="checkbox"]')
    expect(inputs[2]?.attributes('disabled')).toBeDefined()

    await inputs[0]?.setValue(true)
    expect(wrapper.emitted('selection-change')?.[0]).toEqual([['1'], [data[0]]])
    expect(wrapper.emitted('select')?.[0]).toEqual([true, data[0], [data[0]]])

    await wrapper.find('thead input[type="checkbox"]').setValue(true)
    expect(last(wrapper.emitted('selection-change'))?.[0]).toEqual(['1', '2'])
    expect(wrapper.emitted('select-all')?.[0]?.[0]).toBe(true)
  })

  it('supports radio selection and controlled selected keys', async () => {
    const wrapper = mountTable({ rowSelection: { type: 'radio' } })
    const radios = wrapper.findAll('tbody input[type="radio"]')
    await radios[0]?.setValue(true)
    await radios[1]?.setValue(true)
    expect(last(wrapper.emitted('selection-change'))).toEqual([['2'], [data[1]]])

    const controlled = mountTable({ rowSelection: { selectedRowKeys: ['1'] } })
    const checkboxes = controlled.findAll('tbody input[type="checkbox"]')
    expect((checkboxes[0]!.element as HTMLInputElement).checked).toBe(true)
    await checkboxes[1]?.setValue(true)
    expect((checkboxes[0]!.element as HTMLInputElement).checked).toBe(true)
    expect((checkboxes[1]!.element as HTMLInputElement).checked).toBe(false)
    expect(controlled.emitted('update:selectedRowKeys')?.[0]).toEqual([['1', '2']])
  })

  it('selects and clears all rows when controlled keys update in the parent', async () => {
    const hostData = [...data, { key: '4', name: '赵六', age: 26, city: '北京' }]
    const Host = defineComponent({
      components: { Table },
      setup() {
        const selectedRowKeys = ref(['2'])
        const rowSelection = computed<TableRowSelection<User>>(() => ({
          selectedRowKeys: selectedRowKeys.value,
          checkboxProps: (record) => ({ disabled: record.key === '1' }),
        }))
        return { columns, data: hostData, rowSelection, selectedRowKeys }
      },
      template:
        '<Table :columns="columns" :data="data" :row-selection="rowSelection" @selection-change="selectedRowKeys = $event" />',
    })
    const wrapper = mount(Host)
    wrappers.push(wrapper)
    const header = wrapper.find('thead input[type="checkbox"]')
    const checkedRows = () =>
      wrapper
        .findAll('tbody input[type="checkbox"]')
        .map((input) => (input.element as HTMLInputElement).checked)

    await header.setValue(true)
    expect(last(wrapper.findComponent(Table).emitted('selection-change'))?.[0]).toEqual([
      '2',
      '3',
      '4',
    ])
    expect(checkedRows()).toEqual([false, true, true, true])
    expect((header.element as HTMLInputElement).checked).toBe(true)

    await header.setValue(false)
    expect(last(wrapper.findComponent(Table).emitted('selection-change'))?.[0]).toEqual([])
    expect(checkedRows()).toEqual([false, false, false, false])
    expect((header.element as HTMLInputElement).checked).toBe(false)
  })

  it('expands tree rows and links parent-child selection when configured', async () => {
    const treeData: User[] = [
      {
        key: 'parent',
        name: '父级',
        age: 40,
        city: '杭州',
        children: [
          { key: 'child-1', name: '子级一', age: 10, city: '杭州' },
          { key: 'child-2', name: '子级二', age: 12, city: '杭州' },
        ],
      },
    ]
    const wrapper = mountTable({
      data: treeData,
      rowSelection: { checkStrictly: false },
    })
    expect(bodyRows(wrapper)).toHaveLength(1)

    await wrapper.find('.el-like-table__tree-toggle').trigger('click')
    expect(bodyRows(wrapper)).toHaveLength(3)
    expect(wrapper.emitted('expand')?.[0]).toEqual([treeData[0], true])

    const parentCheckbox = wrapper.find('tbody input[type="checkbox"]')
    await parentCheckbox.setValue(true)
    expect(last(wrapper.emitted('selection-change'))?.[0]).toEqual(['parent', 'child-1', 'child-2'])
  })

  it('renders expandable details and honors controlled expanded keys', async () => {
    const wrapper = mountTable(
      {
        defaultExpandedRowKeys: ['2'],
        expandProps: { expandRowByClick: true },
      },
      {
        expandedRow: ({ record }: { record: User }) =>
          h('div', { class: 'detail' }, `${record.name}的详情`),
      },
    )
    expect(wrapper.find('.detail').text()).toBe('李四的详情')

    await wrapper.find('.el-like-table__expand-button').trigger('click')
    expect(wrapper.findAll('.detail')).toHaveLength(2)
    expect(wrapper.emitted('expanded-rows-change')?.[0]).toEqual([['2', '1']])

    const controlled = mountTable({ expandedRowKeys: [] }, { expandedRow: () => '详情' })
    await controlled.find('.el-like-table__expand-button').trigger('click')
    expect(controlled.find('.el-like-table__expanded-row').exists()).toBe(false)
    expect(controlled.emitted('update:expandedRowKeys')?.[0]).toEqual([['1']])
  })

  it('forwards row and cell callbacks and renders fixed columns', async () => {
    const onClick = vi.fn<(event: MouseEvent) => void>()
    const onDoubleClick = vi.fn<(event: MouseEvent) => void>()
    const onCellClick = vi.fn<(event: MouseEvent) => void>()
    const wrapper = mountTable({
      scroll: { x: 800, y: 300 },
      rowClassName: (record) => `row-${record.key}`,
      onRow: () => ({ onClick, onDoubleClick }),
      columns: [
        { title: '姓名', dataIndex: 'name', fixed: 'left', width: 120 },
        {
          title: '操作',
          dataIndex: 'city',
          fixed: 'right',
          width: 100,
          onCell: () => ({ onClick: onCellClick }),
        },
      ],
    })
    const firstRow = bodyRows(wrapper)[0]
    await firstRow?.trigger('click')
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('row-click')?.[0]?.slice(0, 2)).toEqual([data[0], 0])

    await firstRow?.trigger('dblclick')
    expect(onDoubleClick).toHaveBeenCalledTimes(1)
    await firstRow?.findAll('td')[1]?.trigger('click')
    expect(onCellClick).toHaveBeenCalledTimes(1)
    expect(firstRow?.classes()).toContain('row-1')
    expect(wrapper.find('td.is-fixed-left').attributes('style')).toContain('left: 0px')
    expect(wrapper.find('td.is-fixed-right').attributes('style')).toContain('right: 0px')
    expect(wrapper.find('.el-like-table__scroll-container').attributes('style')).toContain(
      'max-height: 300px',
    )
  })

  it('exposes selection, sorting, filtering and expansion controls', async () => {
    const wrapper = mountTable({
      columns: [
        { title: '姓名', dataIndex: 'name' },
        { title: '年龄', dataIndex: 'age', sorter: (a, b) => a.age - b.age },
        {
          title: '城市',
          dataIndex: 'city',
          filters: [{ text: '杭州', value: '杭州' }],
          defaultFilters: ['杭州'],
        },
      ],
      rowSelection: {},
    })
    const exposed = wrapper.vm as unknown as TableExpose<User>
    expect(bodyRows(wrapper)).toHaveLength(2)

    exposed.clearFilter()
    await nextTick()
    expect(bodyRows(wrapper)).toHaveLength(3)
    exposed.toggleRowSelection(data[0]!, true)
    expect(last(wrapper.emitted('selection-change'))).toEqual([['1'], [data[0]]])
    expect(exposed.getSelectionRows()).toEqual([data[0]])
    exposed.clearSelection()
    expect(exposed.getSelectionRows()).toEqual([])

    exposed.toggleRowExpansion(data[0]!, true)
    expect(wrapper.emitted('expand')).toBeUndefined()
    await wrapper.find('.el-like-table__sort-button').trigger('click')
    exposed.clearSort()
    await nextTick()
    expect(bodyRows(wrapper).map((row) => row.findAll('td')[1]?.text() ?? '')).toEqual([
      '张三',
      '李四',
      '王五',
    ])
  })
})
