# Tabs 标签页

通过 `Tabs + TabPane` 切换局部内容。旧面板上移淡出，新面板错峰淡入，完整过渡约 **400ms**，不使用会制造空白间隔的 `out-in` 模式。

## 基础用法

```vue
<template>
  <el-like-tabs v-model="activeName" @change="handleChange">
    <el-like-tab-pane name="profile" label="个人资料">
      个人资料内容
    </el-like-tab-pane>
    <el-like-tab-pane name="messages" label="消息通知">
      消息通知内容
    </el-like-tab-pane>
    <el-like-tab-pane name="advanced" label="高级设置" disabled>
      高级设置内容
    </el-like-tab-pane>
  </el-like-tabs>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { TabName } from 'element-like'

const activeName = ref<TabName>('profile')
const handleChange = (name: TabName) => console.log(name)
</script>
```

不传 `modelValue` 时默认选中第一个未禁用面板。支持 `label` 插槽自定义标签：

```vue
<el-like-tab-pane name="messages">
  <template #label>消息通知 <span>3</span></template>
  消息通知内容
</el-like-tab-pane>
```

不需要动画时，在 `Tabs` 上关闭即可，面板内容和事件行为不变：

```vue
<el-like-tabs v-model="activeName" :animated="false">
  <!-- TabPane 内容 -->
</el-like-tabs>
```

## 过渡时序

| 阶段 | 时间 | 效果 |
| --- | --- | --- |
| 旧面板离场 | 0–200ms | 透明度降至 0，向上移动 8px |
| 新面板入场 | 160–400ms | 从下方 8px 进入，透明度升至 1 |

旧面板在离场时绝对定位并保留在容器中，新面板正常参与布局，因此容器不会先塌成 0 高度。两段动画重叠 40ms，不存在“旧内容已消失、新内容尚未插入”的白屏窗口。系统开启“减少动态效果”时自动取消位移、延迟和过渡。

## API

### Tabs 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `model-value` | `string \| number` | `undefined` | 当前面板；支持 `v-model` |
| `animated` | `boolean` | `true` | 是否启用 400ms 交错过渡；设为 `false` 时直接切换 |
| `aria-label` | `string` | `'标签页'` | tablist 的无障碍名称 |

### Tabs 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:modelValue` | `(name: TabName)` | 激活面板变化时触发 |
| `change` | `(name: TabName)` | 激活面板变化时触发 |
| `tab-click` | `(name: TabName, event: MouseEvent)` | 点击可用标签时触发，包括当前标签 |

### TabPane 属性

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `name` | `string \| number` | 必填 | 面板唯一标识 |
| `label` | `string` | `''` | 标签文案，缺省时展示 `name` |
| `disabled` | `boolean` | `false` | 是否禁用 |

### 键盘操作

- `←` / `↑`：激活上一个可用面板，循环切换。
- `→` / `↓`：激活下一个可用面板，循环切换。
- `Home` / `End`：激活第一个 / 最后一个可用面板。

## 路由页面复用

演示站路由出口在 `App.vue` 中复用了名为 `el-like-fade-up` 的 `<Transition>`。路由以 `route.path` 为 key，仅路径变化时切换页面，查询参数更新不会重播整页动画。离场元素的定位容器需要设置 `position: relative`。
