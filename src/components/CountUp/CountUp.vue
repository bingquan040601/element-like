<template>
  <span
    ref="rootRef"
    class="el-like-count-up"
    :class="{
      'is-running': isRunning,
      'is-paused': isPaused,
      'is-finished': isFinished,
    }"
  >
    <span class="el-like-count-up__value" aria-hidden="true">
      <slot :value="currentValue" :formatted-value="formattedValue">
        {{ formattedValue }}
      </slot>
    </span>
    <span class="el-like-count-up__accessible">{{ formattedEndValue }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { countUpProps } from './props'
import type { CountUpEasingFunction, CountUpEasingName, CountUpExpose } from './props'

defineOptions({ name: 'ElLike-CountUp' })

const props = defineProps(countUpProps)
const emit = defineEmits<{
  start: []
  pause: []
  resume: []
  reset: []
  finish: [value: number]
}>()

const toFiniteNumber = (value: number | undefined, fallback = 0) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback
const toNonNegativeNumber = (value: number | undefined, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback

const initialValue = computed(() => toFiniteNumber(props.startValue))
const targetValue = computed(() => toFiniteNumber(props.endValue))
const normalizedThreshold = computed(() =>
  Math.min(1, Math.max(0, toFiniteNumber(props.threshold, 0.2))),
)

const rootRef = ref<HTMLElement>()
const currentValue = ref(initialValue.value)
const isRunning = ref(false)
const isPaused = ref(false)
const isFinished = ref(false)

const easingHandlers: Record<CountUpEasingName, CountUpEasingFunction> = {
  linear: (progress) => progress,
  easeOut: (progress) => 1 - Math.pow(1 - progress, 3),
  easeInOut: (progress) =>
    progress < 0.5 ? 4 * Math.pow(progress, 3) : 1 - Math.pow(-2 * progress + 2, 3) / 2,
}

let animationFrameId: number | null = null
let observer: IntersectionObserver | null = null
let mounted = false
let isInView = !props.startOnView
let hasPlayed = false
let hasEmittedStart = false
let startTimestamp: number | null = null
let elapsedBeforePause = 0
let animationFrom = initialValue.value
let animationTo = targetValue.value
let animationDuration = 0
let animationDelay = 0

const formatNumber = (value: number): string => {
  const decimals = Math.min(20, Math.max(0, Math.trunc(toFiniteNumber(props.decimals))))
  const [integerPart = '', decimalPart] = toFiniteNumber(value).toFixed(decimals).split('.')
  const groupedInteger = props.separator
    ? integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, () => props.separator)
    : integerPart
  const formattedDecimal =
    decimalPart === undefined ? '' : `${props.decimalSeparator}${decimalPart}`
  return `${props.prefix}${groupedInteger}${formattedDecimal}${props.suffix}`
}

const formattedValue = computed(
  () => props.formatter?.(currentValue.value) ?? formatNumber(currentValue.value),
)
const formattedEndValue = computed(
  () => props.formatter?.(targetValue.value) ?? formatNumber(targetValue.value),
)

const cancelFrame = () => {
  if (animationFrameId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(animationFrameId)
  }
  animationFrameId = null
}

const finish = () => {
  cancelFrame()
  currentValue.value = animationTo
  isRunning.value = false
  isPaused.value = false
  isFinished.value = true
  emit('finish', animationTo)
}

const tick = (timestamp: number) => {
  if (!isRunning.value) return
  if (startTimestamp === null) startTimestamp = timestamp

  elapsedBeforePause += Math.max(0, timestamp - startTimestamp)
  startTimestamp = timestamp
  const activeElapsed = elapsedBeforePause - animationDelay

  if (activeElapsed < 0) {
    animationFrameId = window.requestAnimationFrame(tick)
    return
  }

  if (!hasEmittedStart) {
    hasEmittedStart = true
    emit('start')
  }

  const progress = animationDuration === 0 ? 1 : Math.min(1, activeElapsed / animationDuration)
  const easing =
    typeof props.easing === 'function'
      ? props.easing
      : (easingHandlers[props.easing] ?? easingHandlers.easeOut)
  const easingResult = easing(progress)
  const easedProgress = Number.isFinite(easingResult)
    ? Math.min(1, Math.max(0, easingResult))
    : progress
  currentValue.value = animationFrom + (animationTo - animationFrom) * easedProgress

  if (progress >= 1) finish()
  else animationFrameId = window.requestAnimationFrame(tick)
}

const start = () => {
  cancelFrame()
  animationFrom = initialValue.value
  animationTo = targetValue.value
  animationDuration = toNonNegativeNumber(props.duration, 2000)
  animationDelay = toNonNegativeNumber(props.delay, 0)
  elapsedBeforePause = 0
  startTimestamp = null
  hasEmittedStart = false
  hasPlayed = true
  currentValue.value = animationFrom
  isFinished.value = false
  isPaused.value = false

  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduceMotion || (animationDuration === 0 && animationDelay === 0)) {
    hasEmittedStart = true
    emit('start')
    finish()
    return
  }

  isRunning.value = true
  animationFrameId = window.requestAnimationFrame(tick)
}

const pause = () => {
  if (!isRunning.value) return
  cancelFrame()
  isRunning.value = false
  isPaused.value = true
  emit('pause')
}

const resume = () => {
  if (!isPaused.value || isFinished.value) return
  isPaused.value = false
  isRunning.value = true
  startTimestamp = null
  emit('resume')
  animationFrameId = window.requestAnimationFrame(tick)
}

const resetState = (shouldEmit: boolean) => {
  cancelFrame()
  currentValue.value = initialValue.value
  isRunning.value = false
  isPaused.value = false
  isFinished.value = false
  startTimestamp = null
  elapsedBeforePause = 0
  hasEmittedStart = false
  if (shouldEmit) emit('reset')
}

const reset = () => resetState(true)

const setupAutoplay = () => {
  observer?.disconnect()
  observer = null
  resetState(false)
  hasPlayed = false

  if (!props.autoplay) {
    isInView = !props.startOnView
    return
  }

  if (!props.startOnView || typeof IntersectionObserver === 'undefined') {
    isInView = true
    start()
    return
  }

  isInView = false
  observer = new IntersectionObserver(
    (entries) => {
      const entry = entries[0]
      if (!entry) return
      const isVisible = entry.isIntersecting && entry.intersectionRatio >= normalizedThreshold.value
      const wasInView = isInView
      isInView = isVisible

      if (isVisible) {
        if (!wasInView && (!props.once || !hasPlayed)) start()
      } else if (!props.once) {
        hasPlayed = false
        resetState(false)
      }
    },
    { threshold: normalizedThreshold.value },
  )
  if (rootRef.value) observer.observe(rootRef.value)
}

watch([initialValue, targetValue], () => {
  if (!mounted) return
  resetState(false)
  hasPlayed = false
  if (props.autoplay && isInView) start()
})

watch(
  () => [props.autoplay, props.startOnView, props.threshold],
  () => {
    if (mounted) setupAutoplay()
  },
)

onMounted(() => {
  mounted = true
  setupAutoplay()
})

onBeforeUnmount(() => {
  mounted = false
  cancelFrame()
  observer?.disconnect()
})

defineExpose<CountUpExpose>({ start, pause, resume, reset })
</script>
