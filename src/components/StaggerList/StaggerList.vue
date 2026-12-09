<template>
  <Transition appear name="el-like-stagger-list">
    <component :is="tag" class="el-like-stagger-list" :style="listStyle">
      <TransitionGroup appear name="el-like-stagger-list-item">
        <component
          :is="itemTag"
          v-for="(item, index) in items"
          :key="resolveKey(item, index)"
          class="el-like-stagger-list__item"
          :style="getItemStyle(index)"
        >
          <slot :item="item" :index="index" />
        </component>
      </TransitionGroup>
    </component>
  </Transition>
</template>

<script setup lang="ts" generic="T">
import type { CSSProperties } from 'vue'
import { computed } from 'vue'
import type { StaggerListKey, StaggerListProps, StaggerListSlotProps } from './props'

defineOptions({ name: 'ElLike-StaggerList' })

const props = withDefaults(defineProps<StaggerListProps<T>>(), {
  tag: 'ul',
  itemTag: 'li',
  delay: 50,
  interval: 50,
  duration: 360,
  distance: 12,
})

defineSlots<{
  default(props: StaggerListSlotProps<T>): unknown
}>()

const toNonNegative = (value: number) => (Number.isFinite(value) ? Math.max(0, value) : 0)

const duration = computed(() => toNonNegative(props.duration))
const delay = computed(() => toNonNegative(props.delay))
const interval = computed(() => toNonNegative(props.interval))
const distance = computed(() => (Number.isFinite(props.distance) ? props.distance : 0))

const listStyle = computed<CSSProperties>(() => ({
  '--el-stagger-list-duration': `${duration.value}ms`,
  '--el-stagger-list-distance': `${distance.value}px`,
}))

const getItemStyle = (index: number): CSSProperties => ({
  '--el-stagger-list-item-delay': `${delay.value + interval.value * index}ms`,
})

const resolveKey = (item: T, index: number): StaggerListKey => {
  if (typeof props.itemKey === 'function') return props.itemKey(item, index)

  if (props.itemKey && item !== null && typeof item === 'object') {
    const key = Reflect.get(item, props.itemKey)
    if (typeof key === 'string' || typeof key === 'number' || typeof key === 'symbol') return key
  }

  return index
}
</script>
