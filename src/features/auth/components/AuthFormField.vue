<template>
  <div class="auth-form-field">
    <ElLikeInput
      :id="inputId"
      :model-value="props.modelValue"
      :input-class="['auth-form-field__input', { 'is-shaking': isShaking }]"
      :label="props.label"
      :name="props.name"
      :type="props.type"
      :autocomplete="props.autocomplete"
      :placeholder="props.placeholder"
      :maxlength="props.maxlength"
      :invalid="Boolean(props.error)"
      :aria-describedby="props.error ? errorId : undefined"
      :required="props.required"
      :disabled="props.disabled"
      @animationend="isShaking = false"
      @update:model-value="handleUpdate"
    />
    <p v-if="props.error" :id="errorId" class="auth-form-field__error" role="alert">
      {{ props.error }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref, useId, watch } from 'vue'
import ElLikeInput from '@/components/Input/Input.vue'

interface Props {
  label: string
  name: string
  modelValue: string
  type?: 'text' | 'password' | 'email'
  autocomplete?: string
  placeholder?: string
  maxlength?: number
  required?: boolean
  disabled?: boolean
  error?: string
  shakeKey?: number
}

const props = withDefaults(defineProps<Props>(), {
  type: 'text',
  autocomplete: 'off',
  placeholder: '',
  required: true,
  disabled: false,
  error: '',
  shakeKey: 0,
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const inputId = useId()
const errorId = `${inputId}-error`
const isShaking = ref(false)

watch(
  () => props.shakeKey,
  async () => {
    if (!props.error) return
    isShaking.value = false
    await nextTick()
    isShaking.value = Boolean(props.error)
  },
)

const handleUpdate = (value: string) => {
  emit('update:modelValue', value)
}
</script>

<style scoped lang="scss">
.auth-form-field {
  display: grid;
  gap: 7px;

  :deep(.auth-form-field__input.is-shaking) {
    animation: auth-field-shake 360ms cubic-bezier(0.36, 0.07, 0.19, 0.97);
  }

  &__error {
    margin: 0;
    color: var(--el-color-danger);
    font-size: var(--el-font-size-extra-small);
    line-height: 1.5;
  }
}

@keyframes auth-field-shake {
  0%,
  100% {
    transform: translateX(0);
  }

  20% {
    transform: translateX(-5px);
  }

  40% {
    transform: translateX(4px);
  }

  60% {
    transform: translateX(-3px);
  }

  80% {
    transform: translateX(2px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .auth-form-field :deep(.auth-form-field__input.is-shaking) {
    animation: none;
  }
}
</style>
