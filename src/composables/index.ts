// 对外 composables 入口：仅导出愿意长期维护的公共 API，不引入组件或全局样式。
export { useFetch } from './useFetch'
export type { UseFetchOptions, UseFetchResult } from './useFetch'
