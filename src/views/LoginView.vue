<template>
  <AuthPageLayout title="欢迎回来" subtitle="登录后探索 Vue 3 组件示例">
    <form class="login-form" novalidate @submit.prevent="handleSubmit">
      <p v-if="errorMessage" class="login-form__error" role="alert">{{ errorMessage }}</p>

      <AuthFormField
        v-model="form.account"
        label="用户名 / 邮箱"
        name="account"
        autocomplete="username"
        placeholder="请输入用户名或邮箱"
        :error="errors.account"
        :shake-key="validationAttempt"
      />
      <AuthFormField
        v-model="form.password"
        label="密码"
        name="password"
        type="password"
        autocomplete="current-password"
        placeholder="请输入密码"
        :error="errors.password"
        :shake-key="validationAttempt"
      />

      <div class="login-form__options">
        <el-like-tooltip
          content="关闭浏览器后仍保留登录状态，直到凭证过期或退出登录"
          placement="top"
        >
          <label class="login-form__option">
            <input v-model="form.remember" type="checkbox" name="remember" />
            <span>保持登录</span>
          </label>
        </el-like-tooltip>
        <el-like-tooltip
          content="登录成功后保存账号和密码，下次自动填入；公用设备请勿使用"
          placement="top"
        >
          <label class="login-form__option">
            <input
              v-model="rememberPassword"
              type="checkbox"
              name="rememberPassword"
              @change="handleRememberPasswordChange"
            />
            <span>记住密码</span>
          </label>
        </el-like-tooltip>
      </div>

      <el-like-button
        class="login-form__submit"
        type="primary"
        size="large"
        native-type="submit"
        :loading="submitting"
        shine
      >
        {{ submitting ? '登录中…' : '登 录' }}
      </el-like-button>
    </form>

    <template #footer>
      还没有账号？
      <RouterLink :to="{ name: 'register', query: route.query }">立即注册</RouterLink>
    </template>
  </AuthPageLayout>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import { useFetch } from '@/composables/useFetch'
import {
  clearRememberedCredentials,
  restoreRememberedCredentials,
  saveRememberedCredentials,
} from '@/features/auth/authStorage'
import AuthFormField from '@/features/auth/components/AuthFormField.vue'
import AuthPageLayout from '@/features/auth/components/AuthPageLayout.vue'
import type { LoginCredentials } from '@/features/auth/types'
import { getSafeRedirect } from '@/features/auth/utils'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const rememberedCredentials = restoreRememberedCredentials()
const form = reactive<LoginCredentials>({
  account: rememberedCredentials?.account ?? 'admin',
  password: rememberedCredentials?.password ?? '12345678',
  remember: true,
})
const rememberPassword = ref(rememberedCredentials !== null)
const errors = reactive({ account: '', password: '' })
const validationAttempt = ref(0)
const {
  error: loginError,
  isLoading: submitting,
  refetch: login,
} = useFetch((signal) => authStore.login(form, signal), [], { immediate: false })
const errorMessage = computed(() => {
  if (!loginError.value) return ''
  return loginError.value instanceof ApiError ? loginError.value.message : '登录失败，请稍后重试'
})

const handleRememberPasswordChange = () => {
  if (!rememberPassword.value) clearRememberedCredentials()
}

const handleSubmit = async () => {
  if (submitting.value) return
  loginError.value = null
  errors.account = form.account.trim() ? '' : '请输入用户名或邮箱'
  errors.password = form.password ? '' : '请输入密码'
  if (errors.account || errors.password) {
    validationAttempt.value += 1
    return
  }

  try {
    const succeeded = await login()
    if (!succeeded) return

    if (rememberPassword.value) {
      saveRememberedCredentials({ account: form.account.trim(), password: form.password })
    } else {
      clearRememberedCredentials()
    }
    await router.replace(getSafeRedirect(route.query.redirect))
  } catch (error) {
    // refetch 已接管请求异常；这里保留存储或路由异常的原页面提示行为。
    loginError.value = error instanceof Error ? error : new Error(String(error))
  }
}
</script>

<style scoped lang="scss">
.login-form {
  display: grid;
  gap: 18px;

  &__error {
    margin: 0;
    padding: 10px 12px;
    border: 1px solid var(--el-color-danger-light-5);
    border-radius: 8px;
    background-color: var(--el-color-danger-light-9);
    color: var(--el-color-danger);
    font-size: var(--el-font-size-small);
    line-height: 1.5;
  }

  &__options {
    display: flex;
    flex-wrap: wrap;
    justify-self: start;
    gap: 8px 24px;
  }

  &__option {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 20px;
    color: var(--el-text-color-regular);
    font-size: var(--el-font-size-small);
    cursor: pointer;

    input {
      display: inline-grid;
      flex-shrink: 0;
      box-sizing: border-box;
      place-content: center;
      width: 16px;
      height: 16px;
      margin: 0;
      border: 1px solid var(--el-border-color);
      border-radius: var(--el-border-radius-small);
      background-color: var(--el-bg-color);
      appearance: none;
      cursor: pointer;

      &::after {
        width: 4px;
        height: 8px;
        margin-top: -2px;
        border: solid var(--el-color-white);
        border-width: 0 2px 2px 0;
        content: '';
        opacity: 0;
        transform: rotate(45deg);
      }

      &:checked {
        border-color: var(--el-color-primary);
        background-color: var(--el-color-primary);

        &::after {
          opacity: 1;
        }
      }

      &:focus-visible {
        outline: 2px solid var(--el-color-primary-light-5);
        outline-offset: 2px;
      }
    }
  }

  &__submit {
    width: 100%;
    height: 44px;
    margin-top: 2px;
    border-radius: 8px;
    box-shadow: 0 6px 16px rgb(64 158 255 / 20%);
    font-weight: var(--el-font-weight-primary);
    letter-spacing: 0.04em;
    transition:
      transform var(--el-transition-duration-fast),
      box-shadow var(--el-transition-duration-fast),
      background-color var(--el-transition-duration-fast),
      border-color var(--el-transition-duration-fast);

    &:not(:disabled):hover {
      transform: translateY(-1px);
      box-shadow: 0 9px 20px rgb(64 158 255 / 26%);
    }

    &:not(:disabled):active {
      transform: translateY(0);
    }
  }
}
</style>
