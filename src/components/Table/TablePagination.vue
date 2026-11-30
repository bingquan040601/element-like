<template>
  <div class="el-like-table__pagination" :class="`is-${size}`" aria-label="表格分页">
    <div v-if="config.showTotal" class="el-like-table__pagination-total">
      <component :is="totalContent" v-if="totalContent" />
      <template v-else>共 {{ total }} 条</template>
    </div>

    <select
      v-if="config.sizeCanChange"
      class="el-like-table__page-size"
      :value="pageSize"
      :disabled="config.disabled"
      aria-label="每页条数"
      @change="changePageSize"
    >
      <option v-for="option in normalizedSizeOptions" :key="option" :value="option">
        {{ option }} 条/页
      </option>
    </select>

    <button
      class="el-like-table__page-arrow"
      type="button"
      :disabled="config.disabled || current <= 1"
      aria-label="上一页"
      @click="changePage(current - 1, pageSize)"
    >
      <span aria-hidden="true">&lsaquo;</span>
    </button>
    <Pager
      v-if="!config.simple"
      :total="pageCount"
      :current-page="current"
      :page-count="7"
      :size="pagerSize"
      @current-change="changePage($event, pageSize)"
    />
    <span v-else class="el-like-table__simple-page">{{ current }} / {{ pageCount }}</span>
    <button
      class="el-like-table__page-arrow"
      type="button"
      :disabled="config.disabled || current >= pageCount"
      aria-label="下一页"
      @click="changePage(current + 1, pageSize)"
    >
      <span aria-hidden="true">&rsaquo;</span>
    </button>

    <label v-if="config.showJumper" class="el-like-table__jumper">
      前往
      <input
        type="number"
        min="1"
        :max="pageCount"
        :disabled="config.disabled"
        aria-label="跳转页码"
        @keydown.enter="jump"
      />
      页
    </label>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import Pager from '@/components/Pager/Pager.vue'
import type { TablePagination, TableSize } from './props'
import { toPositiveInteger } from './utils'

interface Props {
  config: TablePagination
  current: number
  pageSize: number
  total: number
  size?: TableSize
}

const props = withDefaults(defineProps<Props>(), { size: 'default' })
const emit = defineEmits<{
  change: [current: number, pageSize: number]
}>()

const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))
const pagerSize = computed(() =>
  props.size === 'mini' || props.size === 'small' ? 'small' : 'default',
)
const normalizedSizeOptions = computed(() => {
  const options = props.config.sizeOptions?.length ? props.config.sizeOptions : [10, 20, 50, 100]
  return [...new Set([...options, props.pageSize])]
    .filter((value) => Number.isFinite(value) && value > 0)
    .map((value) => Math.trunc(value))
    .sort((a, b) => a - b)
})
const range = computed<[number, number]>(() => {
  if (props.total === 0) return [0, 0]
  const start = (props.current - 1) * props.pageSize + 1
  return [Math.min(start, props.total), Math.min(start + props.pageSize - 1, props.total)]
})
const totalContent = computed(() => {
  if (typeof props.config.showTotal !== 'function') return undefined
  const render = props.config.showTotal
  return () => render(props.total, range.value)
})

const changePage = (page: number, pageSize: number) => {
  if (props.config.disabled) return
  const current = Math.min(pageCount.value, Math.max(1, toPositiveInteger(page, 1)))
  if (current === props.current && pageSize === props.pageSize) return
  emit('change', current, pageSize)
}

const changePageSize = (event: Event) => {
  const pageSize = toPositiveInteger(Number((event.target as HTMLSelectElement).value), 10)
  const resetCurrent = props.config.pageSizeChangeResetCurrent ?? true
  changePage(resetCurrent ? 1 : props.current, pageSize)
}

const jump = (event: KeyboardEvent) => {
  const input = event.target as HTMLInputElement
  changePage(Number(input.value), props.pageSize)
  input.value = ''
}
</script>

<style lang="scss" scoped>
/* 组件样式统一维护在 styles/components/table.scss */
</style>
