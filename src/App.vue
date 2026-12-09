<template>
  <header v-if="!isBlankLayout" class="app-header">
    <div class="app-header__inner">
      <RouterLink to="/" class="app-brand">
        <span class="app-brand__logo" aria-hidden="true"></span>
        <span class="app-brand__name">Element-Like</span>
      </RouterLink>
      <div
        class="app-header__nav"
        :class="{
          'is-scrollable-left': canScrollLeft,
          'is-scrollable-right': canScrollRight,
        }"
      >
        <nav
          ref="navRef"
          class="app-nav"
          aria-label="组件导航"
          @scroll="updateNavScrollState"
          @wheel="handleNavWheel"
        >
          <RouterLink v-for="item in navItems" :key="item.name" :to="{ name: item.name }">
            {{ item.label }}
          </RouterLink>
        </nav>
      </div>
      <RouterLink
        v-if="documentationRoute"
        :to="documentationRoute"
        class="app-doc-button el-like-button el-like-button--primary is-plain"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="预览使用文档（新页签打开）"
        title="在新页签中预览使用文档"
      >
        <font-awesome-icon icon="book-open" aria-hidden="true" />
        <span class="app-doc-button__label">预览使用文档</span>
      </RouterLink>
      <UserMenu />
    </div>
  </header>

  <RouterView v-slot="{ Component: PageComponent, route: pageRoute }">
    <div class="app-viewport">
      <Transition name="el-like-fade-up">
        <div
          :key="pageRoute.path"
          class="app-page"
          :class="pageRoute.meta.layout === 'blank' ? 'app-page--blank' : 'app-main'"
          :role="pageRoute.meta.layout === 'blank' ? undefined : 'main'"
        >
          <component :is="PageComponent" />
        </div>
      </Transition>
    </div>
  </RouterView>
</template>

<script setup lang="ts">
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

// blank 布局不会渲染用户菜单；异步加载避免登录页连带下载菜单及其弹窗依赖。
const UserMenu = defineAsyncComponent(() => import('@/features/auth/components/UserMenu.vue'))
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const isBlankLayout = computed(() => route.meta.layout === 'blank')
const documentationRoute = computed(() =>
  route.meta.documentation
    ? { name: 'component-doc', params: { componentName: route.meta.documentation } }
    : undefined,
)
const navRef = ref<HTMLElement>()
const canScrollLeft = ref(false)
const canScrollRight = ref(false)

// 登录 / 刷新后通过 /users/me 校验 token 并同步最新资料。
// 网络暂时失败时保留本地会话；401 由 HTTP 层统一清理并跳转登录页。
watch(
  () => authStore.accessToken,
  (token) => {
    if (token && !authStore.profileLoaded) {
      void authStore.fetchCurrentUser().catch(() => {})
    }
  },
  { immediate: true },
)

// 导航项从当前 Router 的路由配置派生（单一数据源）：增删带 label 的
// 路由时导航自动同步；登录页没有 label，不会进入主导航。
const navItems = router.options.routes.flatMap((item) =>
  item.name && item.meta?.label ? [{ name: item.name, label: item.meta.label }] : [],
)

const updateNavScrollState = () => {
  const nav = navRef.value
  if (!nav) {
    canScrollLeft.value = false
    canScrollRight.value = false
    return
  }

  const maxScrollLeft = Math.max(0, nav.scrollWidth - nav.clientWidth)
  canScrollLeft.value = nav.scrollLeft > 1
  canScrollRight.value = nav.scrollLeft < maxScrollLeft - 1
}

const handleNavWheel = (event: WheelEvent) => {
  const nav = navRef.value
  if (!nav || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return

  const maxScrollLeft = Math.max(0, nav.scrollWidth - nav.clientWidth)
  const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY
  const canScroll =
    (delta < 0 && nav.scrollLeft > 0) || (delta > 0 && nav.scrollLeft < maxScrollLeft)
  if (!canScroll) return

  event.preventDefault()
  nav.scrollLeft = Math.min(maxScrollLeft, Math.max(0, nav.scrollLeft + delta))
  updateNavScrollState()
}

const revealActiveNavItem = async (behavior: ScrollBehavior) => {
  await nextTick()
  const nav = navRef.value
  const activeItem = nav?.querySelector<HTMLElement>('.router-link-active')
  if (!nav || !activeItem) return

  const navRect = nav.getBoundingClientRect()
  const itemRect = activeItem.getBoundingClientRect()
  let offset = 0
  if (itemRect.left < navRect.left) offset = itemRect.left - navRect.left - 12
  else if (itemRect.right > navRect.right) offset = itemRect.right - navRect.right + 12

  if (offset !== 0) {
    const maxScrollLeft = Math.max(0, nav.scrollWidth - nav.clientWidth)
    const left = Math.min(maxScrollLeft, Math.max(0, nav.scrollLeft + offset))
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (typeof nav.scrollTo === 'function') {
      nav.scrollTo({ left, behavior: reduceMotion ? 'auto' : behavior })
    } else {
      nav.scrollLeft = left
    }
  }
  updateNavScrollState()
}

watch(
  () => route.name,
  (_, previousName) => {
    console.log('Route changed from', previousName, 'to', route.name)
    void revealActiveNavItem(previousName ? 'smooth' : 'auto')
  },
  { immediate: true, flush: 'post' },
)

onMounted(() => {
  window.addEventListener('resize', updateNavScrollState)
  updateNavScrollState()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateNavScrollState)
})
</script>

<style scoped lang="scss">
/* 导航栏：Element Plus 文档站风格——吸顶 + 毛玻璃 + 下划线生长动画。
   颜色、字号、过渡时长全部消费 styles/vars.scss 的全局设计 token，
   不在组件内自定义变量。 */
.app-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background-color: color-mix(in srgb, var(--el-color-white) 80%, transparent);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--el-menu-border-color);

  &__inner {
    display: flex;
    align-items: center;
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 24px;
  }

  &__nav {
    position: relative;
    flex: 1;
    min-width: 0;

    &::before,
    &::after {
      position: absolute;
      z-index: 1;
      top: 0;
      bottom: 0;
      width: 28px;
      content: '';
      opacity: 0;
      pointer-events: none;
      transition: opacity var(--el-transition-duration-fast);
    }

    &::before {
      left: 0;
      background: linear-gradient(to right, var(--el-bg-color), transparent);
    }

    &::after {
      right: 0;
      background: linear-gradient(to left, var(--el-bg-color), transparent);
    }

    &.is-scrollable-left::before,
    &.is-scrollable-right::after {
      opacity: 1;
    }
  }
}

.app-doc-button {
  flex-shrink: 0;
  margin-left: 16px;
  text-decoration: none;
}

.app-brand {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  margin-right: 32px;
  text-decoration: none;

  &__logo {
    position: relative;
    flex: 0 0 auto;
    width: 30px;
    height: 30px;
    margin-right: 10px;
    border-radius: 9px;
    background: linear-gradient(135deg, var(--el-color-primary), var(--el-color-primary-dark-2));
    box-shadow: 0 6px 16px color-mix(in srgb, var(--el-color-primary) 24%, transparent);

    &::before,
    &::after {
      position: absolute;
      border-radius: 2px;
      background: var(--el-color-white);
      content: '';
    }

    &::before {
      top: 7px;
      left: 7px;
      width: 12px;
      height: 12px;
    }

    &::after {
      right: 6px;
      bottom: 6px;
      width: 7px;
      height: 7px;
      background: var(--el-color-primary-light-5);
    }
  }

  &__name {
    font-size: var(--el-font-size-large);
    font-weight: 600;
    color: var(--el-text-color-primary);
  }
}

.app-nav {
  display: flex;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: thin;
  scrollbar-color: var(--el-border-color) transparent;

  &::-webkit-scrollbar {
    width: 4px;
    height: 4px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    border-radius: var(--el-border-radius-round);
    background-color: var(--el-border-color);
  }

  &::-webkit-scrollbar-button {
    display: none;
    width: 0;
    height: 0;
  }

  &:hover::-webkit-scrollbar-thumb {
    background-color: var(--el-text-color-secondary);
  }

  a {
    position: relative;
    display: flex;
    flex-shrink: 0;
    align-items: center;
    height: var(--el-menu-item-height);
    padding: 0 20px;
    font-size: var(--el-font-size-base);
    color: var(--el-text-color-primary);
    text-decoration: none;
    transition: color var(--el-transition-duration);

    &::after {
      position: absolute;
      right: 20px;
      bottom: 0;
      left: 20px;
      height: 2px;
      background-color: var(--el-color-primary);
      content: '';
      opacity: 0;
      transform: scaleX(0);
      transition:
        opacity var(--el-transition-duration),
        transform var(--el-transition-duration);
    }

    &:hover {
      color: var(--el-color-primary);

      &::after {
        opacity: 0.3;
        transform: scaleX(1);
      }
    }

    &.router-link-active {
      color: var(--el-color-primary);

      &::after {
        opacity: 1;
        transform: scaleX(1);
      }
    }
  }
}

.app-viewport {
  position: relative;

  // 左右都定位后，默认页的 auto 外边距在离场时仍能居中，宽度也不会跳变。
  > .app-page.el-like-fade-up-leave-active {
    right: 0;
    width: auto;
  }
}

.app-main {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
}

@media (max-width: 640px) {
  .app-header__inner {
    padding: 0 12px;
  }

  .app-brand {
    margin-right: 12px;

    &__name {
      display: none;
    }
  }

  .app-nav a {
    padding: 0 12px;
  }

  .app-doc-button {
    margin-left: 8px;
    padding: 8px 10px;

    &__label {
      display: none;
    }
  }
}
</style>
