import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import SiteComponents from '@/site'
import { configureHttpClient } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import router from './router'
import './styles/index.scss'

const app = createApp(App)
const pinia = createPinia()

app.use(SiteComponents)
app.use(pinia)
app.use(router)

const authStore = useAuthStore(pinia)
configureHttpClient({
  getAccessToken: () => authStore.accessToken,
  onUnauthorized: (accessToken) => {
    // 旧请求晚于退出 / 重新登录返回时，不影响当前会话。
    if (accessToken !== authStore.accessToken) return
    authStore.clearSession()
    const currentRoute = router.currentRoute.value
    if (currentRoute.name === 'login') return
    void router.replace({
      name: 'login',
      query: { redirect: currentRoute.fullPath },
    })
  },
})

// 等首次导航与鉴权守卫完成后再渲染，避免登录页短暂落入默认布局并加载用户菜单。
await router.isReady()
app.mount('#app')
