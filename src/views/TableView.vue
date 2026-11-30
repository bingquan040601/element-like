<template>
  <div class="table-page">
    <h1>数据表格 Table</h1>
    <p class="table-page__intro">
      支持排序、筛选、分页、选择、树形数据、展开行和固定列，满足常见数据展示与交互需求。
    </p>

    <section class="table-section">
      <h2>基础用法</h2>
      <p class="table-section__description">
        通过 columns 描述列，dataIndex
        支持嵌套路径；年龄可排序，部门可筛选，姓名与操作列固定在两侧。
      </p>
      <el-like-table
        row-key="id"
        :columns="basicColumns"
        :data="employees.slice(0, 6)"
        :scroll="{ x: 960 }"
        stripe
        border-cell
      >
        <template #cell-status="{ value }">
          <span class="table-status" :class="value === '在职' ? 'is-active' : 'is-leave'">
            {{ value }}
          </span>
        </template>
        <template #cell-salary="{ value }">
          <span class="table-salary">¥ {{ Number(value).toLocaleString() }}</span>
        </template>
        <template #cell-actions="{ record }">
          <button class="table-action" type="button" @click="lastAction = `编辑：${record.name}`">
            编辑
          </button>
        </template>
      </el-like-table>
      <p class="table-section__result">{{ lastAction || '点击操作列查看行事件示例' }}</p>
    </section>

    <section class="table-section">
      <h2>选择与展开</h2>
      <p class="table-section__description">
        rowSelection 支持受控选中项和禁用行；expandedRow 插槽接收当前 record 与 rowIndex。
      </p>
      <div class="table-section__toolbar">
        <span>已选择：{{ selectedRowKeys.join('、') || '无' }}</span>
        <el-like-button size="small" @click="selectedRowKeys = []">清空选择</el-like-button>
      </div>
      <el-like-table
        row-key="id"
        :columns="selectionColumns"
        :data="employees.slice(0, 4)"
        :row-selection="rowSelection"
        :expand-props="{ rowExpandable: (record: Employee) => record.status === '在职' }"
        @selection-change="handleSelectionChange"
      >
        <template #expandedRow="{ record }">
          <div class="table-detail">
            <strong>{{ record.name }} · {{ record.title }}</strong>
            <span>{{ record.department }}，月薪 ¥ {{ record.salary.toLocaleString() }}</span>
          </div>
        </template>
      </el-like-table>
    </section>

    <section class="table-section">
      <h2>树形数据</h2>
      <p class="table-section__description">
        默认字段为 children，可通过 childrenColumnName 修改；checkStrictly 为 false 时父子选择联动。
      </p>
      <el-like-table
        row-key="id"
        :columns="treeColumns"
        :data="treeData"
        :default-expanded-row-keys="['engineering']"
        :row-selection="{ checkStrictly: false }"
        :expand-props="{ strictTreeData: false }"
      />
    </section>

    <section class="table-section">
      <h2>分页</h2>
      <p class="table-section__description">
        分页作用于排序和筛选后的数据；change 事件统一返回 pagination、sorter、filters 和 action。
      </p>
      <el-like-table
        row-key="id"
        :columns="selectionColumns"
        :data="employees"
        :pagination="pagination"
        size="small"
        @change="handleTableChange"
      />
      <p class="table-section__result">最近一次变更：{{ lastChangeAction || '暂无' }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type {
  TableChangeAction,
  TableChangeExtra,
  TableColumn,
  TableFilters,
  TableKey,
  TablePagination,
  TablePaginationState,
  TableRowSelection,
  TableSorterInfo,
} from '@/components/Table/props'

interface Employee {
  id: string
  name: string
  title: string
  department: string
  status: '在职' | '休假'
  salary: number
  children?: Employee[]
}

const departments = ['研发中心', '产品设计', '市场运营']
const titles = ['前端工程师', '产品经理', '视觉设计师', '运营专员']
const employees: Employee[] = Array.from({ length: 23 }, (_, index) => ({
  id: String(index + 1),
  name: ['林晓', '陈默', '周雨', '许安', '沈舟', '顾言'][index % 6] + ` ${index + 1}`,
  title: titles[index % titles.length]!,
  department: departments[index % departments.length]!,
  status: index % 5 === 0 ? '休假' : '在职',
  salary: 12000 + (index % 8) * 2500,
}))

const basicColumns: TableColumn<Employee>[] = [
  { title: '姓名', dataIndex: 'name', key: 'name', width: 140, fixed: 'left' },
  {
    title: '职位',
    dataIndex: 'title',
    key: 'title',
    width: 160,
    ellipsis: true,
  },
  {
    title: '部门',
    dataIndex: 'department',
    key: 'department',
    width: 150,
    filters: departments.map((department) => ({ text: department, value: department })),
  },
  {
    title: '薪资',
    dataIndex: 'salary',
    key: 'salary',
    width: 150,
    align: 'right',
    sorter: (a, b) => a.salary - b.salary,
  },
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    width: 100,
    filters: [
      { text: '在职', value: '在职' },
      { text: '休假', value: '休假' },
    ],
  },
  { title: '操作', key: 'actions', width: 90, fixed: 'right', align: 'center' },
]

const selectionColumns: TableColumn<Employee>[] = [
  { title: '姓名', dataIndex: 'name' },
  { title: '职位', dataIndex: 'title' },
  { title: '部门', dataIndex: 'department' },
  { title: '薪资', dataIndex: 'salary', align: 'right', sorter: (a, b) => a.salary - b.salary },
]

const treeColumns: TableColumn<Employee>[] = [
  { title: '成员 / 小组', dataIndex: 'name' },
  { title: '职位', dataIndex: 'title' },
  { title: '部门', dataIndex: 'department' },
  { title: '状态', dataIndex: 'status' },
]

const treeData: Employee[] = [
  {
    id: 'engineering',
    name: '前端小组',
    title: '6 人',
    department: '研发中心',
    status: '在职',
    salary: 0,
    children: employees.slice(0, 2).map((employee) => ({ ...employee })),
  },
  {
    id: 'design',
    name: '设计小组',
    title: '2 人',
    department: '产品设计',
    status: '在职',
    salary: 0,
    children: employees.slice(2, 3).map((employee) => ({ ...employee })),
  },
]

const selectedRowKeys = ref<TableKey[]>(['2'])
const rowSelection = computed<TableRowSelection<Employee>>(() => ({
  selectedRowKeys: selectedRowKeys.value,
  fixed: true,
  checkboxProps: (record) => ({ disabled: record.status === '休假' }),
}))
const handleSelectionChange = (keys: TableKey[]) => {
  selectedRowKeys.value = keys
}
const pagination: TablePagination = {
  defaultPageSize: 5,
  showTotal: true,
  sizeCanChange: true,
  sizeOptions: [5, 10, 20],
  showJumper: true,
}
const lastAction = ref('')
const lastChangeAction = ref<TableChangeAction>()
const handleTableChange = (
  _pagination: TablePaginationState,
  _sorter: TableSorterInfo<Employee> | TableSorterInfo<Employee>[],
  _filters: TableFilters,
  extra: TableChangeExtra<Employee>,
) => {
  lastChangeAction.value = extra.action
}
</script>

<style scoped lang="scss">
.table-page {
  min-width: 0;

  &__intro {
    margin-top: 8px;
    color: var(--el-text-color-secondary);
  }
}

.table-section {
  min-width: 0;
  margin-top: 32px;

  h2 {
    margin-bottom: 12px;
  }

  &__description {
    margin-top: 0;
    margin-bottom: 18px;
    color: var(--el-text-color-secondary);
  }

  &__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 12px;
    color: var(--el-text-color-secondary);
    font-size: var(--el-font-size-small);
  }

  &__result {
    margin: 10px 0 0;
    color: var(--el-text-color-secondary);
    font-size: var(--el-font-size-small);
  }
}

.table-status {
  display: inline-flex;
  align-items: center;
  gap: 6px;

  &::before {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background-color: var(--el-color-success);
    content: '';
  }

  &.is-leave::before {
    background-color: var(--el-color-warning);
  }
}

.table-salary {
  font-variant-numeric: tabular-nums;
}

.table-action {
  padding: 2px 4px;
  border: 0;
  background: transparent;
  color: var(--el-color-primary);
  cursor: pointer;
}

.table-detail {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 24px;
  color: var(--el-text-color-secondary);
}
</style>
