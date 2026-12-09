import type { PropType } from 'vue'
import type { TabName } from '../Tabs/props'

export const tabPaneProps = {
  /** 面板唯一标识，与 Tabs 的 v-model 对应 */
  name: {
    type: [String, Number] as PropType<TabName>,
    required: true as const,
  },
  /** 标签文案；也可通过 label 插槽自定义 */
  label: {
    type: String,
    default: '',
  },
  /** 禁用后不可通过点击或键盘激活 */
  disabled: Boolean,
}
