<template>
  <div class="input-page">
    <h1>输入框 Input</h1>
    <p class="input-page__intro">
      使用真实 label 的浮动输入框。空值且未聚焦时标签位于框内，聚焦或输入后缩小到边框上。
    </p>

    <section class="input-section">
      <h2>浮动标签</h2>
      <p class="input-section__description">
        标签不会消失；placeholder 仅在标签浮动后作为辅助提示显示。
      </p>
      <div class="input-section__grid">
        <el-like-input
          v-model="account"
          label="用户名 / 邮箱"
          name="demo-account"
          placeholder="请输入用户名或邮箱"
        />
        <el-like-input
          v-model="nickname"
          label="昵称"
          name="demo-nickname"
          placeholder="请输入昵称"
        />
      </div>
      <el-like-button class="input-section__action" @click="account = ''">
        清空用户名
      </el-like-button>
    </section>

    <section class="input-section">
      <h2>输入状态</h2>
      <div class="input-section__grid">
        <el-like-input
          v-model="password"
          label="密码"
          name="demo-password"
          type="password"
          autocomplete="new-password"
          placeholder="8-72 位字符"
        />
        <el-like-input model-value="暂不可编辑" label="禁用状态" disabled />
        <el-like-input
          v-model="invalidValue"
          label="错误状态"
          invalid
          aria-describedby="input-demo-error"
        />
      </div>
      <p id="input-demo-error" class="input-section__error">错误状态通过 invalid 属性设置。</p>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const account = ref('')
const nickname = ref('已有内容')
const password = ref('')
const invalidValue = ref('')
</script>

<style scoped lang="scss">
.input-page {
  max-width: 920px;

  &__intro {
    margin-top: 8px;
    color: var(--el-text-color-secondary);
  }
}

.input-section {
  margin-top: 32px;

  h2 {
    margin-bottom: 12px;
  }

  &__description {
    margin-top: 0;
    margin-bottom: 18px;
    color: var(--el-text-color-secondary);
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px 16px;
  }

  &__action {
    margin-top: 18px;
  }

  &__error {
    margin: 10px 0 0;
    color: var(--el-color-danger);
    font-size: var(--el-font-size-small);
  }
}

@media (max-width: 640px) {
  .input-section__grid {
    grid-template-columns: 1fr;
  }
}
</style>
