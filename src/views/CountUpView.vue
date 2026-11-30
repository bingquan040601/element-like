<template>
  <div class="count-up-page">
    <h1>数字滚动 CountUp</h1>
    <p class="count-up-page__intro">
      基于 requestAnimationFrame 的数值动画，支持格式化、缓动、视口触发和完整播放控制。
    </p>

    <section class="count-up-section">
      <h2>数值与格式化</h2>
      <p class="count-up-section__description">
        支持千分位、小数位、自定义小数点和前后缀，等宽数字可减少动画期间的布局抖动。
      </p>
      <div class="count-up-section__metrics">
        <div class="count-up-metric">
          <span class="count-up-metric__label">累计用户</span>
          <el-like-count-up
            class="count-up-metric__value"
            :end-value="98650"
            :duration="2200"
            suffix=" 人"
          />
        </div>
        <div class="count-up-metric">
          <span class="count-up-metric__label">年度营收</span>
          <el-like-count-up
            class="count-up-metric__value count-up-metric__value--accent"
            :end-value="128560.75"
            :decimals="2"
            :duration="2600"
            prefix="¥"
            easing="easeInOut"
          />
        </div>
      </div>
    </section>

    <section class="count-up-section">
      <h2>播放控制</h2>
      <p class="count-up-section__description">
        通过组件实例方法重新播放、暂停、继续或重置；暂停后续播会保留当前时间线。
      </p>
      <el-like-count-up
        ref="counterRef"
        class="count-up-section__controlled"
        :end-value="100"
        :duration="4000"
        suffix="%"
        easing="linear"
        @start="playbackStatus = '播放中'"
        @pause="playbackStatus = '已暂停'"
        @resume="playbackStatus = '播放中'"
        @reset="playbackStatus = '已重置'"
        @finish="playbackStatus = '已完成'"
      />
      <p class="count-up-section__status">当前状态：{{ playbackStatus }}</p>
      <div class="count-up-section__actions">
        <el-like-button type="primary" @click="counterRef?.start()">重新播放</el-like-button>
        <el-like-button @click="counterRef?.pause()">暂停</el-like-button>
        <el-like-button @click="counterRef?.resume()">继续</el-like-button>
        <el-like-button @click="counterRef?.reset()">重置</el-like-button>
      </div>
    </section>

    <section class="count-up-section">
      <h2>视口触发与自定义内容</h2>
      <p class="count-up-section__description">
        startOnView 在进入视口时播放，once 为 false 时离开视口会重置；默认插槽可自定义视觉内容。
      </p>
      <div class="count-up-section__viewport">
        <span>滚动离开再回来可重新播放</span>
        <el-like-count-up
          :end-value="86.54"
          :duration="1800"
          start-on-view
          :once="false"
          :formatter="formatScore"
        >
          <template #default="{ formattedValue }">
            <strong class="count-up-section__score">{{ formattedValue }}</strong>
          </template>
        </el-like-count-up>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { CountUpExpose } from '@/components/CountUp/props'

const counterRef = ref<CountUpExpose>()
const playbackStatus = ref('等待播放')
const formatScore = (value: number) => `${value.toFixed(1)} / 100`
</script>

<style scoped lang="scss">
.count-up-page {
  max-width: 920px;

  &__intro {
    margin-top: 8px;
    color: var(--el-text-color-secondary);
  }
}

.count-up-section {
  margin-top: 32px;

  h2 {
    margin-bottom: 12px;
  }

  &__description {
    margin-top: 0;
    margin-bottom: 18px;
    color: var(--el-text-color-secondary);
  }

  &__metrics {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  &__controlled {
    color: var(--el-color-primary);
    font-size: 36px;
    font-weight: 600;
  }

  &__status {
    margin: 10px 0;
    color: var(--el-text-color-secondary);
    font-size: var(--el-font-size-small);
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  &__viewport {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    padding: 24px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--el-border-radius-base);
    background: var(--el-fill-color-extra-light);
    color: var(--el-text-color-secondary);
  }

  &__score {
    color: var(--el-color-success);
    font-size: 32px;
    font-weight: 600;
  }
}

.count-up-metric {
  display: grid;
  gap: 12px;
  padding: 24px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base);
  background: var(--el-bg-color);

  &__label {
    color: var(--el-text-color-secondary);
    font-size: var(--el-font-size-small);
  }

  &__value {
    color: var(--el-text-color-primary);
    font-size: clamp(24px, 4vw, 36px);
    font-weight: 600;

    &--accent {
      color: var(--el-color-primary);
    }
  }
}

@media (max-width: 640px) {
  .count-up-section {
    &__metrics {
      grid-template-columns: 1fr;
    }

    &__viewport {
      align-items: flex-start;
      flex-direction: column;
    }
  }
}
</style>
