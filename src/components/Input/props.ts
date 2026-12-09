import type { HTMLAttributes, PropType } from 'vue'

export const inputTypes = ['text', 'password', 'email', 'search', 'tel', 'url', 'number'] as const
export type InputType = (typeof inputTypes)[number]

export interface InputExpose {
  focus: () => void
  blur: () => void
  select: () => void
}

export const inputProps = {
  /** 输入值；空值且未聚焦时，标签位于输入框内 */
  modelValue: {
    type: String,
    default: '',
  },
  /** 使用原生 label 渲染；聚焦或有值时缩小到边框上 */
  label: {
    type: String,
    default: '',
  },
  type: {
    type: String as PropType<InputType>,
    default: 'text' as InputType,
    validator: (value: string) => inputTypes.includes(value as InputType),
  },
  id: {
    type: String,
    default: undefined,
  },
  name: {
    type: String,
    default: undefined,
  },
  /** 辅助提示，不替代 label；有浮动标签时仅在浮动后展示 */
  placeholder: {
    type: String,
    default: '',
  },
  autocomplete: {
    type: String,
    default: 'off',
  },
  maxlength: {
    type: Number,
    default: undefined,
  },
  /** 普通 class/style 作用于组件根节点，inputClass 专门定制原生输入框 */
  inputClass: {
    type: [String, Array, Object] as PropType<HTMLAttributes['class']>,
    default: '',
  },
  required: Boolean,
  disabled: Boolean,
  readonly: Boolean,
  invalid: Boolean,
}
