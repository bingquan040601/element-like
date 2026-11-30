<template>
  <span ref="rootRef" class="el-like-table__filter" @click.stop>
    <button
      ref="triggerRef"
      class="el-like-table__filter-trigger"
      :class="{ 'is-active': active || visible }"
      type="button"
      :aria-label="visible ? '关闭筛选' : '打开筛选'"
      :aria-expanded="visible"
      :aria-controls="menuId"
      @click="emit('update:visible', !visible)"
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M2 3h12l-4.5 5v4L6.5 13V8L2 3Z" fill="currentColor" />
      </svg>
    </button>

    <Teleport to="body">
      <div
        v-if="visible"
        :id="menuId"
        ref="menuRef"
        class="el-like-table__filter-dropdown"
        :style="menuStyle"
        role="dialog"
        aria-label="列筛选"
        @click.stop
      >
        <div class="el-like-table__filter-options">
          <label
            v-for="option in options"
            :key="String(option.value)"
            class="el-like-table__filter-option"
          >
            <input
              :type="multiple ? 'checkbox' : 'radio'"
              :checked="draftValues.includes(option.value)"
              @change="toggleValue(option.value)"
            />
            <span>{{ option.text }}</span>
          </label>
          <div v-if="options.length === 0" class="el-like-table__filter-empty">暂无筛选项</div>
        </div>
        <div class="el-like-table__filter-footer">
          <button type="button" @click="reset">重置</button>
          <button class="is-primary" type="button" @click="confirm">确定</button>
        </div>
      </div>
    </Teleport>
  </span>
</template>

<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import type { TableFilterOption, TableFilterValue } from './props'

interface Props {
  options?: TableFilterOption[]
  selectedValues?: TableFilterValue[]
  multiple?: boolean
  visible?: boolean
  active?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  options: () => [],
  selectedValues: () => [],
  multiple: true,
  visible: false,
  active: false,
})

const emit = defineEmits<{
  'update:visible': [visible: boolean]
  confirm: [values: TableFilterValue[]]
}>()

const menuId = `el-like-table-filter-${useId()}`
const rootRef = ref<HTMLElement>()
const triggerRef = ref<HTMLButtonElement>()
const menuRef = ref<HTMLElement>()
const draftValues = ref<TableFilterValue[]>([])
const menuStyle = ref<CSSProperties>({})

const updatePosition = async () => {
  if (!props.visible) return
  await nextTick()
  const trigger = triggerRef.value
  const menu = menuRef.value
  if (!trigger || !menu || typeof window === 'undefined') return

  const rect = trigger.getBoundingClientRect()
  const menuWidth = menu.offsetWidth || 200
  const menuHeight = menu.offsetHeight || 200
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8))
  const below = rect.bottom + 6
  const top =
    below + menuHeight > window.innerHeight && rect.top - menuHeight - 6 >= 8
      ? rect.top - menuHeight - 6
      : below
  menuStyle.value = { left: `${left}px`, top: `${top}px` }
}

const close = () => emit('update:visible', false)

const handlePointerDown = (event: MouseEvent) => {
  const target = event.target as Node | null
  if (!target || rootRef.value?.contains(target) || menuRef.value?.contains(target)) return
  close()
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Escape') return
  close()
  triggerRef.value?.focus()
}

const handleScroll = () => close()

watch(
  () => props.visible,
  (visible) => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return
    if (visible) {
      draftValues.value = [...props.selectedValues]
      void updatePosition()
      document.addEventListener('mousedown', handlePointerDown)
      document.addEventListener('keydown', handleKeydown)
      window.addEventListener('scroll', handleScroll, true)
    } else {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeydown)
      window.removeEventListener('scroll', handleScroll, true)
    }
  },
  { immediate: true },
)

watch(
  () => props.selectedValues,
  (values) => {
    if (props.visible) draftValues.value = [...values]
  },
)

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handlePointerDown)
  document.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('scroll', handleScroll, true)
})

const toggleValue = (value: TableFilterValue) => {
  if (!props.multiple) {
    draftValues.value = [value]
    return
  }
  draftValues.value = draftValues.value.includes(value)
    ? draftValues.value.filter((item) => item !== value)
    : [...draftValues.value, value]
}

const reset = () => {
  draftValues.value = []
  emit('confirm', [])
  close()
}

const confirm = () => {
  emit('confirm', [...draftValues.value])
  close()
}
</script>

<style lang="scss" scoped>
/* 组件样式统一维护在 styles/components/table.scss */
</style>
