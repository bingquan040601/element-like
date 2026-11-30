# CountUp 数字滚动

基于 `requestAnimationFrame` 的数值动画组件，支持数字格式化、视口触发、播放控制和自定义内容。

## 基础用法

```vue
<template>
  <ElLikeCountUp :end-value="2026" />
  <ElLikeCountUp :end-value="128560.75" :decimals="2" prefix="¥" />
</template>
```

## 播放控制

```vue
<template>
  <ElLikeCountUp ref="counterRef" :end-value="100" suffix="%" />
  <button @click="counterRef?.start()">重新播放</button>
  <button @click="counterRef?.pause()">暂停</button>
  <button @click="counterRef?.resume()">继续</button>
  <button @click="counterRef?.reset()">重置</button>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { CountUpExpose } from 'element-like'

const counterRef = ref<CountUpExpose>()
</script>
```

## 视口触发

```vue
<template>
  <!-- 进入视口后播放一次；浏览器不支持 IntersectionObserver 时立即播放 -->
  <ElLikeCountUp :end-value="1000" start-on-view />

  <!-- 离开视口后重置，再次进入时重新播放 -->
  <ElLikeCountUp :end-value="1000" start-on-view :once="false" />
</template>
```

## 自定义格式化与插槽

```vue
<template>
  <ElLikeCountUp :end-value="86.54" :formatter="formatScore">
    <template #default="{ formattedValue }">
      <strong>{{ formattedValue }}</strong>
    </template>
  </ElLikeCountUp>
</template>

<script setup lang="ts">
const formatScore = (value: number) => `${value.toFixed(1)} / 100`
</script>
```

## Props

| 名称                | 类型                                                                   | 默认值      | 说明                                 |
| ------------------- | ---------------------------------------------------------------------- | ----------- | ------------------------------------ |
| `end-value`         | `number`                                                               | 必填        | 目标数值，非有限数值按 `0` 处理      |
| `start-value`       | `number`                                                               | `0`         | 起始数值                             |
| `duration`          | `number`                                                               | `2000`      | 滚动时长，单位 ms；`0` 表示立即完成  |
| `delay`             | `number`                                                               | `0`         | 播放延迟，单位 ms                    |
| `decimals`          | `number`                                                               | `0`         | 保留的小数位数，范围 `0–20`          |
| `decimal-separator` | `string`                                                               | `'.'`       | 小数点符号                           |
| `separator`         | `string`                                                               | `','`       | 千分位符号，空字符串关闭分组         |
| `prefix`            | `string`                                                               | `''`        | 数值前缀                             |
| `suffix`            | `string`                                                               | `''`        | 数值后缀                             |
| `autoplay`          | `boolean`                                                              | `true`      | 是否自动播放                         |
| `start-on-view`     | `boolean`                                                              | `false`     | 是否等待进入视口后自动播放           |
| `once`              | `boolean`                                                              | `true`      | 视口模式下是否只播放一次             |
| `threshold`         | `number`                                                               | `0.2`       | 视口触发阈值，范围 `0–1`             |
| `easing`            | `'linear' \| 'easeOut' \| 'easeInOut' \| (progress: number) => number` | `'easeOut'` | 缓动方式                             |
| `formatter`         | `(value: number) => string`                                            | —           | 自定义完整文本，覆盖数字格式和前后缀 |

修改 `startValue` 或 `endValue` 会重置当前动画；自动播放开启且组件可播放时，会从新的起始值滚动到新的目标值。

## Events

| 名称     | 参数              | 说明                         |
| -------- | ----------------- | ---------------------------- |
| `start`  | —                 | 延迟结束、真正开始滚动时触发 |
| `pause`  | —                 | 暂停时触发                   |
| `resume` | —                 | 继续播放时触发               |
| `reset`  | —                 | 调用实例 `reset` 方法时触发  |
| `finish` | `(value: number)` | 到达目标值时触发             |

## Expose

| 方法       | 说明                          |
| ---------- | ----------------------------- |
| `start()`  | 从 `startValue` 重新播放      |
| `pause()`  | 暂停在当前帧                  |
| `resume()` | 从暂停的时间线继续播放        |
| `reset()`  | 停止播放并恢复为 `startValue` |

## Slots

默认插槽提供 `{ value, formattedValue }`：`value` 为当前原始数值，`formattedValue` 为格式化后的完整文本。

## 可访问性

视觉数字逐帧变化，但屏幕阅读器只读取隐藏的最终文本，避免连续播报中间值。系统开启“减少动态效果”时，组件会直接显示目标值并触发 `start`、`finish` 事件。
