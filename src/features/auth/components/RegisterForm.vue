<template>
  <form class="register-form" novalidate @submit.prevent="handleSubmit">
    <p v-if="formError" class="register-form__error" role="alert">{{ formError }}</p>

    <AuthFormField
      v-model="form.username"
      label="用户名"
      name="username"
      autocomplete="username"
      placeholder="3-50 位，字母开头"
      :maxlength="50"
      :error="errors.username"
      :shake-key="validationAttempt"
    />
    <AuthFormField
      v-model="form.email"
      label="邮箱"
      name="email"
      type="email"
      autocomplete="email"
      placeholder="请输入邮箱"
      :error="errors.email"
      :shake-key="validationAttempt"
    />
    <AuthFormField
      v-model="form.nickname"
      label="昵称（选填）"
      name="nickname"
      autocomplete="nickname"
      placeholder="默认使用用户名"
      :maxlength="50"
      :required="false"
      :error="errors.nickname"
      :shake-key="validationAttempt"
    />
    <AuthFormField
      v-model="form.password"
      label="密码"
      name="new-password"
      type="password"
      autocomplete="new-password"
      placeholder="8-72 位"
      :maxlength="72"
      :error="errors.password"
      :shake-key="validationAttempt"
    />
    <AuthFormField
      v-model="form.confirmPassword"
      label="确认密码"
      name="confirm-password"
      type="password"
      autocomplete="new-password"
      placeholder="请再次输入密码"
      :maxlength="72"
      :error="errors.confirmPassword"
      :shake-key="validationAttempt"
    />

    <label class="register-form__remember">
      <input v-model="form.remember" type="checkbox" name="remember" />
      <span>保持登录</span>
    </label>

    <el-like-button
      class="register-form__submit"
      type="primary"
      size="large"
      native-type="submit"
      :loading="submitting"
    >
      {{ submitting ? '注册中…' : '注册并登录' }}
    </el-like-button>
  </form>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError } from '@/api/http'
import { useFetch } from '@/composables/useFetch'
import AuthFormField from '@/features/auth/components/AuthFormField.vue'
import { getSafeRedirect, validateNewPassword } from '@/features/auth'
import { useAuthStore } from '@/stores/auth'

interface RegisterErrors {
  username: string
  email: string
  password: string
  nickname: string
  confirmPassword: string
}

const createErrors = (): RegisterErrors => ({
  username: '',
  email: '',
  password: '',
  nickname: '',
  confirmPassword: '',
})

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const form = reactive({
  username: '',
  email: '',
  password: '',
  nickname: '',
  confirmPassword: '',
  remember: true,
})
const validationErrors = reactive<RegisterErrors>(createErrors())
const validationAttempt = ref(0)
const {
  error: registerError,
  isLoading: submitting,
  refetch: register,
} = useFetch(
  (signal) =>
    authStore.register(
      {
        username: form.username,
        email: form.email,
        password: form.password,
        nickname: form.nickname,
        remember: form.remember,
      },
      signal,
    ),
  [],
  { immediate: false },
)

const apiFieldErrors = computed<RegisterErrors>(() => {
  const fieldErrors = createErrors()
  const error = registerError.value
  if (!(error instanceof ApiError)) return fieldErrors

  for (const detail of error.details) {
    if (detail.field in fieldErrors) {
      fieldErrors[detail.field as keyof RegisterErrors] = detail.message
    }
  }
  if (error.code === 'USERNAME_EXISTS') fieldErrors.username = error.message
  if (error.code === 'EMAIL_EXISTS') fieldErrors.email = error.message
  return fieldErrors
})
const errors = computed<RegisterErrors>(() => ({
  username: apiFieldErrors.value.username || validationErrors.username,
  email: apiFieldErrors.value.email || validationErrors.email,
  password: apiFieldErrors.value.password || validationErrors.password,
  nickname: apiFieldErrors.value.nickname || validationErrors.nickname,
  confirmPassword: apiFieldErrors.value.confirmPassword || validationErrors.confirmPassword,
}))
const formError = computed(() => {
  const error = registerError.value
  if (!error) return ''
  if (!(error instanceof ApiError)) return '注册失败，请稍后重试'
  return Object.values(apiFieldErrors.value).some(Boolean) ? '' : error.message
})

const validate = (): boolean => {
  registerError.value = null
  Object.assign(validationErrors, createErrors())

  if (!/^[A-Za-z][A-Za-z0-9_]{2,49}$/.test(form.username)) {
    validationErrors.username = '用户名需为 3-50 位，以字母开头，仅含字母、数字、下划线'
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    validationErrors.email = '请输入有效的邮箱地址'
  }
  validationErrors.password = validateNewPassword(form.password)
  if (form.nickname.trim().length > 50) validationErrors.nickname = '昵称不能超过 50 位'
  if (form.confirmPassword !== form.password) {
    validationErrors.confirmPassword = '两次输入的密码不一致'
  }

  const isValid = !Object.values(validationErrors).some(Boolean)
  if (!isValid) validationAttempt.value += 1
  return isValid
}

const handleSubmit = async () => {
  if (submitting.value || !validate()) return

  const succeeded = await register()
  if (!succeeded) return

  try {
    await router.replace(getSafeRedirect(route.query.redirect))
  } catch (error) {
    registerError.value = error instanceof Error ? error : new Error(String(error))
  }
}
</script>

<style scoped lang="scss">
.register-form {
  display: grid;
  gap: 14px;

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

  &__remember {
    display: inline-flex;
    align-items: center;
    justify-self: start;
    gap: 8px;
    min-height: 20px;
    color: var(--el-text-color-regular);
    font-size: var(--el-font-size-small);
    cursor: pointer;

    input {
      width: 16px;
      height: 16px;
      margin: 0;
      accent-color: var(--el-color-primary);
      cursor: pointer;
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
