<template>
  <div
    class="el-like-input"
    :class="[
      $attrs.class,
      {
        'has-label': Boolean(props.label),
        'is-floating': isFloating,
        'is-focused': isFocused,
        'is-disabled': props.disabled,
        'is-invalid': props.invalid,
      },
    ]"
    :style="$attrs.style"
  >
    <div class="el-like-input__wrapper">
      <input
        :id="inputId"
        ref="inputRef"
        v-bind="inputAttrs"
        class="el-like-input__input"
        :class="[props.inputClass, { 'is-invalid': props.invalid }]"
        :name="props.name"
        :type="props.type"
        :value="props.modelValue"
        :autocomplete="props.autocomplete"
        :placeholder="visiblePlaceholder"
        :maxlength="props.maxlength"
        :aria-invalid="props.invalid"
        :required="props.required"
        :disabled="props.disabled"
        :readonly="props.readonly"
        @input="handleInput"
        @change="handleChange"
        @focus="handleFocus"
        @blur="handleBlur"
      />
      <label v-if="props.label" class="el-like-input__label" :for="inputId">
        {{ props.label }}
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useAttrs, useId, watch } from 'vue'
import { inputProps } from './props'

defineOptions({
  name: 'ElLike-Input',
  inheritAttrs: false,
})

const props = defineProps(inputProps)
const emit = defineEmits<{
  'update:modelValue': [value: string]
  input: [value: string]
  change: [value: string]
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
}>()

const attrs = useAttrs()
const generatedId = useId()
const inputRef = ref<HTMLInputElement>()
const isFocused = ref(false)
const inputId = computed(() => props.id || generatedId)
const isFloating = computed(() => isFocused.value || props.modelValue.length > 0)
const visiblePlaceholder = computed(() =>
  props.label && !isFloating.value ? undefined : props.placeholder,
)

// class/style 由根节点承接，其余未声明属性（如 aria-describedby）透传给原生输入框。
const inputAttrs = computed(() =>
  Object.fromEntries(Object.entries(attrs).filter(([key]) => key !== 'class' && key !== 'style')),
)

let lastEmittedValue = props.modelValue
watch(
  () => props.modelValue,
  (value) => {
    lastEmittedValue = value
  },
)

const emitModelValue = (value: string) => {
  lastEmittedValue = value
  emit('update:modelValue', value)
}

const syncModelValue = (value: string) => {
  // 自动填充可能只更新原生 value；同时去重连续的 input/change/blur。
  if (value !== props.modelValue && value !== lastEmittedValue) emitModelValue(value)
}

const handleInput = (event: Event) => {
  const value = (event.target as HTMLInputElement).value
  emitModelValue(value)
  emit('input', value)
}

const handleChange = (event: Event) => {
  const value = (event.target as HTMLInputElement).value
  syncModelValue(value)
  emit('change', value)
}

const handleFocus = (event: FocusEvent) => {
  isFocused.value = true
  emit('focus', event)
}

const handleBlur = (event: FocusEvent) => {
  syncModelValue((event.target as HTMLInputElement).value)
  isFocused.value = false
  emit('blur', event)
}

defineExpose({
  focus: () => inputRef.value?.focus(),
  blur: () => inputRef.value?.blur(),
  select: () => inputRef.value?.select(),
})
</script>
