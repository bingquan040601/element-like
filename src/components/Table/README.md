# Table 数据表格

参考 Arco Design React Table 的 `columns / data / rowKey` 数据模型，按 Vue 3 的 props、slots 和 emits 习惯实现。支持泛型行数据、嵌套字段、多级表头、排序、筛选、分页、单/多选、树形数据、展开行、固定列、吸顶表头、加载和空状态。

## 基础用法

```vue
<template>
  <el-like-table row-key="id" :columns="columns" :data="users" stripe border-cell>
    <template #cell-status="{ value }">
      <span>{{ value === 1 ? '启用' : '停用' }}</span>
    </template>
  </el-like-table>
</template>

<script setup lang="ts">
import type { TableColumn } from 'element-like'

interface User {
  id: number
  name: string
  profile: { age: number }
  status: number
}

const columns: TableColumn<User>[] = [
  { title: '姓名', dataIndex: 'name' },
  {
    title: '年龄',
    dataIndex: 'profile.age',
    sorter: (a, b) => a.profile.age - b.profile.age,
  },
  { title: '状态', dataIndex: 'status' },
]

const users: User[] = [
  { id: 1, name: '张三', profile: { age: 28 }, status: 1 },
  { id: 2, name: '李四', profile: { age: 34 }, status: 0 },
]
</script>
```

`dataIndex` 支持 `a[0].b`、`a["b.c"]` 等嵌套路径。排序、筛选和分页均不会修改传入的 `data`。

## Table Props

| 属性                   | 类型                                                            | 默认值       | 说明                                  |
| ---------------------- | --------------------------------------------------------------- | ------------ | ------------------------------------- |
| columns                | `TableColumn<T>[]`                                              | `[]`         | 列配置，`children` 可生成多级表头     |
| data                   | `T[]`                                                           | `[]`         | 行数据                                |
| rowKey                 | `string \| (record) => string \| number`                        | `'key'`      | 行唯一键，缺失时回退到数据路径        |
| border                 | `boolean \| TableBorder`                                        | `true`       | 外框及横线配置                        |
| borderCell             | `boolean`                                                       | `false`      | 是否显示纵向单元格边框                |
| hover                  | `boolean`                                                       | `true`       | 行悬停效果                            |
| stripe                 | `boolean`                                                       | `false`      | 斑马纹                                |
| size                   | `'default' \| 'middle' \| 'small' \| 'mini'`                    | `'default'`  | 表格密度                              |
| loading                | `boolean \| { text?: string }`                                  | `false`      | 加载遮罩                              |
| noDataElement          | `string`                                                        | `'暂无数据'` | 空数据文本，复杂内容使用 `empty` 插槽 |
| showHeader             | `boolean`                                                       | `true`       | 是否显示表头                          |
| showSorterTooltip      | `boolean`                                                       | `true`       | 是否显示下一次排序提示                |
| tableLayoutFixed       | `boolean`                                                       | `false`      | 是否使用固定表格布局                  |
| pagination             | `boolean \| TablePagination`                                    | `false`      | 分页配置，`false` 展示全部数据        |
| pagePosition           | `'br' \| 'bl' \| 'tr' \| 'tl' \| 'topCenter' \| 'bottomCenter'` | `'br'`       | 分页位置                              |
| scroll                 | `{ x?: number \| string \| boolean; y?: ... }`                  | —            | 横纵向滚动；`y` 会吸顶表头            |
| rowClassName           | `(record, index) => string`                                     | —            | 自定义行类名                          |
| onRow                  | `(record, index) => props`                                      | —            | 行原生属性及事件                      |
| onHeaderRow            | `(columns, index) => props`                                     | —            | 表头行原生属性及事件                  |
| placeholder            | `string`                                                        | `''`         | 空单元格占位符                        |
| childrenColumnName     | `string`                                                        | `'children'` | 树形子节点字段                        |
| indentSize             | `number`                                                        | `15`         | 树形层级缩进像素                      |
| defaultExpandAllRows   | `boolean`                                                       | `false`      | 初始展开全部行                        |
| expandedRowKeys        | `TableKey[]`                                                    | —            | 受控展开行键值                        |
| defaultExpandedRowKeys | `TableKey[]`                                                    | —            | 默认展开行键值                        |
| expandedRowRender      | `(record, index) => VNodeChild`                                 | —            | 展开详情渲染函数，也可使用插槽        |
| expandProps            | `TableExpandProps<T>`                                           | —            | 展开列、行可展开性及点击行展开配置    |
| rowSelection           | `TableRowSelection<T>`                                          | —            | 行选择配置                            |
| footer                 | `(currentPageData) => VNodeChild`                               | —            | 表格尾部                              |
| summary                | `(currentData) => VNodeChild`                                   | —            | 总结栏                                |

## TableColumn

| 属性                                        | 类型                                                     | 说明                                     |
| ------------------------------------------- | -------------------------------------------------------- | ---------------------------------------- |
| title                                       | `string`                                                 | 列标题                                   |
| dataIndex                                   | `string`                                                 | 数据路径                                 |
| key                                         | `string \| number`                                       | 列键，同时用于具名插槽和事件字段         |
| width                                       | `number \| string`                                       | 列宽；固定列建议显式设置                 |
| align                                       | `'left' \| 'center' \| 'right'`                          | 对齐方式                                 |
| fixed                                       | `'left' \| 'right'`                                      | 固定列                                   |
| ellipsis                                    | `boolean`                                                | 内容超长省略                             |
| className                                   | `string \| string[]`                                     | 列类名                                   |
| headerCellStyle / bodyCellStyle / cellStyle | `CSSProperties`                                          | 单元格样式                               |
| placeholder                                 | `string`                                                 | 覆盖表格级空值占位符                     |
| children                                    | `TableColumn<T>[]`                                       | 多级表头子列                             |
| render                                      | `(value, record, index) => VNodeChild`                   | 自定义单元格渲染                         |
| sorter                                      | `boolean \| compareFn \| { compare?, multiple? }`        | 排序；`true` 仅派发事件，适合服务端排序  |
| defaultSortOrder / sortOrder                | `'ascend' \| 'descend'`                                  | 默认/受控排序方向                        |
| sortDirections                              | `SortDirection[]`                                        | 排序循环顺序                             |
| filters                                     | `{ text: string; value: string \| number \| boolean }[]` | 筛选项                                   |
| defaultFilters / filteredValue              | `FilterValue[]`                                          | 默认/受控筛选值                          |
| filterMultiple                              | `boolean`                                                | 是否允许多选筛选，默认 `true`            |
| onFilter                                    | `(value, record) => boolean`                             | 自定义筛选；缺省时按单元格字符串相等匹配 |
| onHeaderCell / onCell                       | `() => props`                                            | 表头/表身单元格原生属性及事件            |

## 选择与展开

```vue
<template>
  <el-like-table
    row-key="id"
    :columns="columns"
    :data="users"
    :row-selection="rowSelection"
    :expanded-row-keys="expandedRowKeys"
    @selection-change="handleSelectionChange"
    @update:expanded-row-keys="expandedRowKeys = $event"
  >
    <template #expandedRow="{ record }">{{ record.name }} 的详细资料</template>
  </el-like-table>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { TableKey } from 'element-like'

const selectedRowKeys = ref<TableKey[]>([])
const expandedRowKeys = ref<TableKey[]>([])
const rowSelection = computed(() => ({
  selectedRowKeys: selectedRowKeys.value,
  checkCrossPage: true,
  checkboxProps: (record: User) => ({ disabled: record.status === 0 }),
}))
const handleSelectionChange = (keys: TableKey[]) => {
  selectedRowKeys.value = keys
}
</script>
```

- `rowSelection.type` 支持 `checkbox` 和 `radio`。
- `checkStrictly: false` 开启父子选择联动。
- 默认换页清空非受控选择；跨页保留时设置 `checkCrossPage: true`。
- `preserveSelectedRowKeys: true` 可在数据删除后保留键值。
- 树形展开和详情展开共用 `expandedRowKeys`，与 Arco 保持一致。
- `expandProps.strictTreeData` 默认 `true`，与 Arco 一致，即至少两个子节点才展示树形展开按钮；设为 `false` 后一个子节点也可展开。

## 分页与服务端数据

`pagination` 支持 `current / pageSize / total / defaultCurrent / defaultPageSize / disabled / hideOnSinglePage / showTotal / sizeCanChange / sizeOptions / pageSizeChangeResetCurrent / showJumper / simple`。

传入 `total` 且当前 `data` 不超过 `pageSize` 时，数据被视为服务端已经分页的当前页，不会再次切片。`sorter: true` 不执行本地排序，通过统一 `change` 事件请求服务端数据。

```vue
<el-like-table
  :pagination="{ current, pageSize, total }"
  @change="handleChange"
  @page-change="fetchPage"
/>
```

`change` 事件参数依次为：

```ts
(
  pagination: { current: number; pageSize: number; total: number },
  sorter: TableSorterInfo<T> | TableSorterInfo<T>[],
  filters: Record<string, TableFilterValue[]>,
  extra: {
    currentData: T[]
    currentAllData: T[]
    action: 'paginate' | 'sort' | 'filter'
  },
) => void
```

## Events

| 事件                   | 参数                                 | 说明                 |
| ---------------------- | ------------------------------------ | -------------------- |
| change                 | `pagination, sorter, filters, extra` | 分页、排序或筛选变化 |
| sort-change            | `TableSorterInfo<T>[]`               | 排序变化             |
| filter-change          | `TableFilters`                       | 筛选变化             |
| page-change            | `current, pageSize`                  | 页码变化             |
| page-size-change       | `pageSize, current`                  | 每页条数变化         |
| selection-change       | `keys, rows`                         | 选择变化             |
| update:selectedRowKeys | `keys`                               | 配合受控选择         |
| select                 | `selected, record, rows`             | 单行选择             |
| select-all             | `selected, rows`                     | 当前页全选           |
| expand                 | `record, expanded`                   | 单行展开/收起        |
| expanded-rows-change   | `keys`                               | 展开行键值变化       |
| update:expandedRowKeys | `keys`                               | 配合受控展开         |
| row-click              | `record, index, event`               | 行点击               |

## Slots

| 插槽                     | 参数                                               | 说明                     |
| ------------------------ | -------------------------------------------------- | ------------------------ |
| cell                     | `{ record, column, value, rowIndex, columnIndex }` | 全局单元格自定义         |
| cell-列key / 列dataIndex | 同上                                               | 指定列单元格，优先级最高 |
| header                   | `{ column, columnIndex }`                          | 全局表头自定义           |
| header-列key             | 同上                                               | 指定列表头               |
| expandedRow              | `{ record, rowIndex, expanded }`                   | 展开详情                 |
| empty                    | —                                                  | 空状态                   |
| loading                  | —                                                  | 加载状态                 |
| summary                  | `{ data }`                                         | 总结栏                   |
| footer                   | `{ data }`                                         | 表格尾部                 |
| pagination               | `{ current, pageSize, total }`                     | 自定义分页区域           |

## 实例方法

通过 `ref` 获取 `TableExpose<T>`：

- `clearSelection()`：清空选择。
- `toggleRowSelection(record, selected?)`：切换指定行选择。
- `getSelectionRows()`：取得当前选中行。
- `toggleRowExpansion(record, expanded?)`：切换指定行展开。
- `clearSort()`：清空非受控排序并派发事件。
- `clearFilter(field?)`：清空全部或指定列筛选。
- `scrollTo(options)`：滚动表格内容区域。

## 首版边界

当前版本没有移植 Arco 的 `components` 标签替换、`virtualized / virtualListProps`、`renderPagination`、`filterDropdown` 等 React 专用或高级扩展点。Vue 场景优先使用上表中的插槽与事件。固定列通过 CSS `sticky` 实现，建议为所有固定列设置明确的像素宽度；非像素百分比宽度在计算相邻固定列偏移时按默认列宽处理。
