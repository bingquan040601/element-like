<template>
  <div class="el-like-tabs">
    <div
      class="el-like-tabs__header"
      role="tablist"
      :aria-label="ariaLabel"
      @keydown="handleKeydown"
    >
      <button
        v-for="pane in panes"
        :id="pane.tabId"
        :key="pane.id"
        :ref="(element) => setTabRef(pane.id, element)"
        class="el-like-tabs__tab"
        :class="{ 'is-active': activeName === pane.name, 'is-disabled': pane.disabled }"
        type="button"
        role="tab"
        :tabindex="activeName === pane.name ? 0 : -1"
        :aria-selected="activeName === pane.name"
        :aria-controls="pane.panelId"
        :disabled="pane.disabled"
        @click="handleTabClick(pane, $event)"
      >
        <component :is="pane.labelSlot" v-if="pane.labelSlot" />
        <template v-else>{{ pane.label || pane.name }}</template>
      </button>
    </div>
    <div class="el-like-tabs__content">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, provide, ref, watch } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { tabsContextKey, tabsProps } from './props'
import type { TabName, TabPaneState } from './props'

defineOptions({ name: 'ElLike-Tabs' })

const props = defineProps(tabsProps)
const emit = defineEmits<{
  'update:modelValue': [name: TabName]
  change: [name: TabName]
  'tab-click': [name: TabName, event: MouseEvent]
}>()

const panes = ref<TabPaneState[]>([])
const activeName = ref<TabName | undefined>(props.modelValue)
const tabElements = new Map<string, HTMLElement>()
const enabledPanes = computed(() => panes.value.filter((pane) => !pane.disabled))

const firstEnabledName = () => enabledPanes.value[0]?.name

const registerPane = (pane: TabPaneState) => {
  panes.value.push(pane)
  // 注册发生在首个 TabPane 渲染之前，同步确定初始项可避免首屏再播一次入场动画。
  if (activeName.value === undefined && !pane.disabled) activeName.value = pane.name
}

const unregisterPane = (id: string) => {
  const index = panes.value.findIndex((pane) => pane.id === id)
  if (index === -1) return

  const [removedPane] = panes.value.splice(index, 1)
  tabElements.delete(id)
  if (removedPane && activeName.value === removedPane.name) {
    activeName.value = firstEnabledName()
  }
}

const activatePane = (pane: TabPaneState) => {
  if (pane.disabled || activeName.value === pane.name) return

  activeName.value = pane.name
  emit('update:modelValue', pane.name)
  emit('change', pane.name)
}

const handleTabClick = (pane: TabPaneState, event: MouseEvent) => {
  if (pane.disabled) return
  emit('tab-click', pane.name, event)
  activatePane(pane)
}

const setTabRef = (id: string, element: Element | ComponentPublicInstance | null) => {
  if (element instanceof HTMLElement) tabElements.set(id, element)
  else tabElements.delete(id)
}

const focusPane = (pane: TabPaneState) => {
  activatePane(pane)
  void nextTick(() => tabElements.get(pane.id)?.focus())
}

const handleKeydown = (event: KeyboardEvent) => {
  const items = enabledPanes.value
  if (items.length === 0) return

  const currentIndex = items.findIndex((pane) => tabElements.get(pane.id) === event.target)
  let nextIndex: number

  switch (event.key) {
    case 'ArrowRight':
    case 'ArrowDown':
      nextIndex = (currentIndex + 1) % items.length
      break
    case 'ArrowLeft':
    case 'ArrowUp':
      nextIndex = currentIndex <= 0 ? items.length - 1 : currentIndex - 1
      break
    case 'Home':
      nextIndex = 0
      break
    case 'End':
      nextIndex = items.length - 1
      break
    default:
      return
  }

  event.preventDefault()
  const nextPane = items[nextIndex]
  if (nextPane) focusPane(nextPane)
}

watch(
  () => props.modelValue,
  (name) => {
    activeName.value = name === undefined ? firstEnabledName() : name
  },
)

// 面板被动态禁用或改名时，确保未受控的 Tabs 不会停留在不存在的面板上。
watch(
  () => panes.value.map((pane) => [pane.name, pane.disabled] as const),
  () => {
    const activePane = panes.value.find((pane) => pane.name === activeName.value)
    if (props.modelValue === undefined && (!activePane || activePane.disabled)) {
      activeName.value = firstEnabledName()
    }
  },
)

provide(tabsContextKey, {
  activeName,
  animated: computed(() => props.animated),
  registerPane,
  unregisterPane,
})
</script>

<style lang="scss" scoped>
/* 组件样式统一维护在 styles/components/tabs.scss，共享全局 token 与切换动效。 */
</style>
