import type { ComputedRef, InjectionKey, PropType, Ref, Slot } from 'vue'

export type TabName = string | number

/** Tabs 通过 provide/inject 与 TabPane 共享当前项和注册表。 */
export interface TabPaneState {
  readonly id: string
  readonly name: TabName
  readonly label: string
  readonly disabled: boolean
  readonly tabId: string
  readonly panelId: string
  readonly labelSlot?: Slot
}

export interface TabsContext {
  activeName: Ref<TabName | undefined>
  animated: ComputedRef<boolean>
  registerPane: (pane: TabPaneState) => void
  unregisterPane: (id: string) => void
}

export const tabsContextKey: InjectionKey<TabsContext> = Symbol('tabsContextKey')

export const tabsProps = {
  /** 当前激活面板的 name；不传时默认选中第一个可用面板 */
  modelValue: {
    type: [String, Number] as PropType<TabName>,
    default: undefined,
  },
  /** 是否启用面板交错过渡；关闭后直接切换内容 */
  animated: {
    type: Boolean,
    default: true,
  },
  /** tablist 的无障碍名称 */
  ariaLabel: {
    type: String,
    default: '标签页',
  },
}
