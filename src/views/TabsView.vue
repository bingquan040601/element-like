<template>
  <div class="tabs-page">
    <h1>标签页 Tabs</h1>
    <p class="tabs-page__intro">
      旧面板上移淡出，新面板错峰淡入，完整切换约 400ms；路由页面复用同一套过渡效果。
    </p>

    <section class="tabs-section">
      <h2>基础用法</h2>
      <div class="tabs-section__toolbar">
        <p class="tabs-section__description">
          点击标签或使用方向键切换，Home / End 可跳到首尾。切换过程中旧、新面板有短暂重叠，不会出现空白帧。
        </p>
        <el-like-button @click="animated = !animated">
          {{ animated ? '关闭过渡' : '开启过渡' }}
        </el-like-button>
      </div>

      <el-like-tabs
        v-model="activeName"
        :animated="animated"
        aria-label="账户管理"
        @change="recordChange"
      >
        <el-like-tab-pane name="profile" label="个人资料">
          <article class="tabs-demo-panel">
            <span class="tabs-demo-panel__eyebrow">PROFILE</span>
            <h3>个人资料</h3>
            <p>管理头像、昵称和个人简介。旧内容会先向上移动一点，再柔和地离开。</p>
            <div class="tabs-demo-panel__placeholder is-large"></div>
            <div class="tabs-demo-panel__placeholder"></div>
          </article>
        </el-like-tab-pane>

        <el-like-tab-pane name="messages">
          <template #label>
            消息通知 <span class="tabs-page__badge">3</span>
          </template>
          <article class="tabs-demo-panel">
            <span class="tabs-demo-panel__eyebrow">NOTIFICATIONS</span>
            <h3>消息通知</h3>
            <p>选择希望接收的通知。新内容在旧内容离场开始 160ms 后进入，总时长保持在 400ms。</p>
            <ul class="tabs-demo-panel__list">
              <li>产品更新与版本公告</li>
              <li>评论、点赞与关注提醒</li>
              <li>账户安全通知</li>
            </ul>
          </article>
        </el-like-tab-pane>

        <el-like-tab-pane name="security" label="安全设置">
          <article class="tabs-demo-panel">
            <span class="tabs-demo-panel__eyebrow">SECURITY</span>
            <h3>安全设置</h3>
            <p>更新密码、管理登录设备并配置双重验证。面板高度由当前内容自然撑开。</p>
            <el-like-button type="primary">检查账户安全</el-like-button>
          </article>
        </el-like-tab-pane>

        <el-like-tab-pane name="advanced" label="高级设置（禁用）" disabled>
          <article class="tabs-demo-panel">当前面板不可访问。</article>
        </el-like-tab-pane>
      </el-like-tabs>

      <p class="tabs-section__status" aria-live="polite">
        当前面板：{{ activeName }}；切换记录：{{ changeLog.join(' → ') || '暂无' }}
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { TabName } from '@/components/Tabs/props'

const activeName = ref<TabName>('profile')
const animated = ref(true)
const changeLog = ref<TabName[]>([])

const recordChange = (name: TabName) => {
  changeLog.value.push(name)
}
</script>

<style scoped lang="scss">
.tabs-page {
  &__intro {
    margin-top: 8px;
    color: var(--el-text-color-secondary);
  }

  &__badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    margin-left: 4px;
    padding: 0 5px;
    border-radius: var(--el-border-radius-round);
    background: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    font-size: var(--el-font-size-extra-small);
    line-height: 1;
  }
}

.tabs-section {
  margin-top: 32px;

  h2 {
    margin-bottom: 12px;
  }

  &__toolbar {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 16px;
  }

  &__description {
    margin: 0;
    color: var(--el-text-color-secondary);
  }

  &__status {
    margin-top: 16px;
    color: var(--el-text-color-secondary);
    font-size: var(--el-font-size-small);
  }
}

.tabs-demo-panel {
  box-sizing: border-box;
  min-height: 220px;
  padding: 24px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: var(--el-border-radius-base);
  background: var(--el-fill-color-blank);

  &__eyebrow {
    color: var(--el-color-primary);
    font-size: var(--el-font-size-extra-small);
    font-weight: 600;
    letter-spacing: 0.08em;
  }

  h3 {
    margin: 8px 0;
    color: var(--el-text-color-primary);
  }

  p {
    max-width: 680px;
    margin-bottom: 20px;
    color: var(--el-text-color-secondary);
  }

  &__placeholder {
    width: 72%;
    height: 12px;
    margin-top: 12px;
    border-radius: var(--el-border-radius-small);
    background: var(--el-fill-color-light);

    &.is-large {
      width: 92%;
      height: 52px;
    }
  }

  &__list {
    margin: 0;
    padding-left: 20px;
    color: var(--el-text-color-regular);
    line-height: 2;
  }
}
</style>
