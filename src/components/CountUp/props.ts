import type { PropType } from 'vue'

export const countUpEasings = ['linear', 'easeOut', 'easeInOut'] as const
export type CountUpEasingName = (typeof countUpEasings)[number]
export type CountUpEasingFunction = (progress: number) => number
export type CountUpEasing = CountUpEasingName | CountUpEasingFunction
export type CountUpFormatter = (value: number) => string

export interface CountUpExpose {
  /** 从 startValue 重新播放。 */
  start: () => void
  /** 暂停在当前帧。 */
  pause: () => void
  /** 从暂停位置继续播放。 */
  resume: () => void
  /** 停止播放并恢复为 startValue。 */
  reset: () => void
}

export interface CountUpSlotProps {
  /** 当前未格式化的数值。 */
  value: number
  /** 当前格式化后的完整文本。 */
  formattedValue: string
}

export const countUpProps = {
  /** 目标数值 */
  endValue: {
    type: Number,
    required: true,
  },
  /** 起始数值 */
  startValue: {
    type: Number,
    default: 0,
  },
  /** 滚动时长，单位 ms；0 表示立即完成 */
  duration: {
    type: Number,
    default: 2000,
  },
  /** 播放延迟，单位 ms */
  delay: {
    type: Number,
    default: 0,
  },
  /** 保留的小数位数，范围 0–20 */
  decimals: {
    type: Number,
    default: 0,
  },
  /** 小数点符号 */
  decimalSeparator: {
    type: String,
    default: '.',
  },
  /** 千分位符号，传空字符串可关闭分组 */
  separator: {
    type: String,
    default: ',',
  },
  /** 数值前缀 */
  prefix: {
    type: String,
    default: '',
  },
  /** 数值后缀 */
  suffix: {
    type: String,
    default: '',
  },
  /** 是否自动播放 */
  autoplay: {
    type: Boolean,
    default: true,
  },
  /** 是否等待组件进入视口后自动播放 */
  startOnView: Boolean,
  /** startOnView 开启时，是否只播放一次；false 时离开视口会重置 */
  once: {
    type: Boolean,
    default: true,
  },
  /** 进入视口的触发阈值，范围 0–1 */
  threshold: {
    type: Number,
    default: 0.2,
  },
  /** 内置缓动名称或自定义缓动函数 */
  easing: {
    type: [String, Function] as PropType<CountUpEasing>,
    default: 'easeOut',
    validator: (value: CountUpEasing) =>
      typeof value === 'function' || countUpEasings.includes(value as CountUpEasingName),
  },
  /** 自定义完整显示文本；设置后覆盖数字格式、前后缀 */
  formatter: {
    type: Function as PropType<CountUpFormatter>,
  },
}
