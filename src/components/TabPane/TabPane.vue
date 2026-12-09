<template>
  <Transition name="el-like-fade-up" :css="isAnimated">
    <div
      v-if="isActive"
      :id="panelId"
      class="el-like-tab-pane is-active"
      role="tabpanel"
      :aria-labelledby="tabId"
      tabindex="0"
    >
      <slot />
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, useId, useSlots } from 'vue'
import { tabsContextKey } from '../Tabs/props'
import { tabPaneProps } from './props'

defineOptions({ name: 'ElLike-TabPane' })

const props = defineProps(tabPaneProps)
const slots = useSlots()
const tabs = inject(tabsContextKey)
const id = useId()
const tabId = `el-like-tab-${id}`
const panelId = `el-like-tab-panel-${id}`

const isActive = computed(() => tabs?.activeName.value === props.name)
const isAnimated = computed(() => tabs?.animated.value ?? false)

if (tabs) {
  tabs.registerPane({
    id,
    get name() {
      return props.name
    },
    get label() {
      return props.label
    },
    get disabled() {
      return props.disabled
    },
    tabId,
    panelId,
    labelSlot: slots.label,
  })

  onBeforeUnmount(() => tabs.unregisterPane(id))
}
</script>

<style lang="scss" scoped>
/* 组件样式统一维护在 styles/components/tabs.scss。 */
</style>
