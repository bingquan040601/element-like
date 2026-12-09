<template>
  <AuthPageLayout :title="content.title" :subtitle="content.subtitle">
    <el-like-tabs :animated="false" v-model="activeName" class="auth-tabs" aria-label="登录与注册">
      <el-like-tab-pane name="login" label="登录">
        <LoginForm />
      </el-like-tab-pane>
      <el-like-tab-pane name="register" label="注册">
        <RegisterForm />
      </el-like-tab-pane>
    </el-like-tabs>
  </AuthPageLayout>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue'
import type { TabName } from '@/components/Tabs/props'
import AuthPageLayout from '@/features/auth/components/AuthPageLayout.vue'

const LoginForm = defineAsyncComponent(() => import('@/features/auth/components/LoginForm.vue'))
const RegisterForm = defineAsyncComponent(
  () => import('@/features/auth/components/RegisterForm.vue'),
)

const activeName = ref<TabName>('login')
const content = computed(() =>
  activeName.value === 'register'
    ? { title: '创建账号', subtitle: '注册成功后自动登录' }
    : { title: '欢迎回来', subtitle: '登录后探索 Vue 3 组件示例' },
)
</script>

<style scoped lang="scss">
.auth-tabs {
  :deep(.el-like-tabs__tab) {
    flex: 1;
    padding: 0 16px;
  }
}
</style>
