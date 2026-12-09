<template>
  <div class="stagger-page">
    <h1>交错列表 StaggerList</h1>
    <p class="stagger-page__intro">
      列表容器先出现，卡片随后依次淡入并上移；默认每项比前一项晚 50ms。
    </p>

    <section class="stagger-section">
      <div class="stagger-section__header">
        <div>
          <h2>卡片交错入场</h2>
          <p class="stagger-section__description">
            通过作用域插槽渲染任意内容，网格布局由外部 class 控制。
          </p>
        </div>
        <el-like-button @click="replay">重新播放</el-like-button>
      </div>

      <el-like-stagger-list
        :key="replayKey"
        :items="cards"
        item-key="id"
        class="stagger-section__grid"
      >
        <template #default="{ item, index }">
          <article class="stagger-card">
            <div class="stagger-card__topline">
              <span class="stagger-card__number">{{ String(index + 1).padStart(2, '0') }}</span>
              <span class="stagger-card__tag">{{ item.tag }}</span>
            </div>
            <h3>{{ item.title }}</h3>
            <p>{{ item.description }}</p>
            <span class="stagger-card__delay">{{ 50 + index * 50 }}ms</span>
          </article>
        </template>
      </el-like-stagger-list>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const replayKey = ref(0)
const cards = [
  { id: 1, tag: '设计', title: '保持节奏', description: '轻微的错峰让内容出现得更有秩序。' },
  { id: 2, tag: '组件', title: '自由插槽', description: '卡片结构不受限制，直接复用现有组件。' },
  { id: 3, tag: '动画', title: '柔和入场', description: '透明度和位移动画组合，减少突兀感。' },
  {
    id: 4,
    tag: '布局',
    title: '响应式网格',
    description: '动画不接管布局，宽度和间距由页面决定。',
  },
  { id: 5, tag: '体验', title: '减少动态', description: '自动尊重系统的减少动态效果设置。' },
  { id: 6, tag: '数据', title: '稳定标识', description: '通过 item-key 在列表更新时保留列表项。' },
]

const replay = () => {
  replayKey.value += 1
}
</script>

<style scoped lang="scss">
.stagger-page {
  &__intro {
    margin-top: 8px;
    color: var(--el-text-color-secondary);
  }
}

.stagger-section {
  margin-top: 32px;

  &__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 18px;

    h2 {
      margin-bottom: 12px;
    }
  }

  &__description {
    margin: 0;
    color: var(--el-text-color-secondary);
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }
}

.stagger-card {
  position: relative;
  box-sizing: border-box;
  height: 100%;
  min-height: 190px;
  padding: 22px;
  overflow: hidden;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  background: var(--el-bg-color);
  box-shadow: 0 6px 20px color-mix(in srgb, var(--el-color-black) 4%, transparent);

  &__topline {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20px;
  }

  &__number {
    color: var(--el-color-primary);
    font-size: 24px;
    font-weight: 600;
  }

  &__tag {
    padding: 3px 8px;
    border-radius: var(--el-border-radius-round);
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    font-size: var(--el-font-size-extra-small);
  }

  h3 {
    margin: 0 0 10px;
    color: var(--el-text-color-primary);
    font-size: var(--el-font-size-medium);
  }

  p {
    margin: 0;
    color: var(--el-text-color-secondary);
    line-height: 1.7;
  }

  &__delay {
    position: absolute;
    right: 20px;
    bottom: 16px;
    color: var(--el-text-color-placeholder);
    font-family: monospace;
    font-size: var(--el-font-size-extra-small);
  }
}

@media (max-width: 800px) {
  .stagger-section__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 520px) {
  .stagger-section {
    &__header {
      align-items: stretch;
      flex-direction: column;
    }

    &__grid {
      grid-template-columns: 1fr;
    }
  }
}
</style>
