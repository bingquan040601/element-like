# StaggerList 交错列表

让列表容器和卡片依次入场。默认容器立即出现，第一张卡片延迟 `50ms`，后续卡片按索引每项再增加 `50ms`，避免整排同时出现。

## 基础用法

```vue
<template>
  <ElLikeStaggerList :items="cards" item-key="id" class="card-grid">
    <template #default="{ item }">
      <article class="card">
        <h3>{{ item.title }}</h3>
        <p>{{ item.description }}</p>
      </article>
    </template>
  </ElLikeStaggerList>
</template>

<script setup lang="ts">
const cards = [
  { id: 1, title: '第一张卡片', description: '延迟 50ms 入场' },
  { id: 2, title: '第二张卡片', description: '延迟 100ms 入场' },
  { id: 3, title: '第三张卡片', description: '延迟 150ms 入场' },
]
</script>

<style scoped>
.card-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
</style>
```

组件只负责入场动画，不限制卡片内容或布局。`class`、`style` 等属性会透传到列表容器。

## 调整节奏

```vue
<template>
  <!-- 第一张等待 100ms，之后每项间隔 80ms，动画持续 420ms -->
  <ElLikeStaggerList
    :items="cards"
    item-key="id"
    :delay="100"
    :interval="80"
    :duration="420"
    :distance="20"
  >
    <template #default="{ item }">
      <div>{{ item.title }}</div>
    </template>
  </ElLikeStaggerList>
</template>
```

第 `index` 项（从 `0` 开始）的延迟为 `delay + index * interval`。若不需要列表容器先出现后的等待，可将 `delay` 设为 `0`。

## 自定义标签

默认渲染 `ul > li`。使用非列表结构时可同时修改容器和列表项标签：

```vue
<template>
  <ElLikeStaggerList :items="cards" tag="div" item-tag="section">
    <template #default="{ item }">{{ item.title }}</template>
  </ElLikeStaggerList>
</template>
```

## Props

| 名称       | 类型                                                                 | 默认值 | 说明                                          |
| ---------- | -------------------------------------------------------------------- | ------ | --------------------------------------------- |
| `items`    | `readonly T[]`                                                       | 必填   | 列表数据                                      |
| `item-key` | `string \| ((item: T, index: number) => string \| number \| symbol)` | —      | 对象字段名或稳定 key 的取值函数，默认使用索引 |
| `tag`      | `string`                                                             | `'ul'` | 列表容器标签                                  |
| `item-tag` | `string`                                                             | `'li'` | 列表项标签                                    |
| `delay`    | `number`                                                             | `50`   | 第一张卡片的入场延迟，单位 ms                 |
| `interval` | `number`                                                             | `50`   | 相邻卡片的入场间隔，单位 ms                   |
| `duration` | `number`                                                             | `360`  | 容器与卡片的过渡时长，单位 ms                 |
| `distance` | `number`                                                             | `12`   | 入场前的纵向偏移，单位 px；负数从上方进入     |

`delay`、`interval`、`duration` 会按非负有限数处理。建议动态增删或排序时提供稳定的 `item-key`。

## Slots

默认插槽提供 `{ item, index }`：`item` 为当前数据项，保留传入数组的元素类型；`index` 为当前索引。

## 说明

组件处理初始挂载及后续新增项的入场，不额外定义离场和排序移动动画。系统开启“减少动态效果”时，过渡时长和延迟会变为 `0`。
