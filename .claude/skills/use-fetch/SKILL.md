---
name: use-fetch
description: 统一项目中的异步请求写法，页面和组件中的请求必须通过 @/composables/useFetch 管理。创建、修改、重构或审查 HTTP/API 请求、数据加载、列表查询、搜索、分页、登录、表单提交、loading/error/refetch、AbortController、取消请求、debounce、防抖或请求竞态相关代码时使用；即使用户没有明确提到 useFetch，也必须遵守。
---

# 使用 useFetch 统一请求

## 强制规则

1. **页面和组件中的异步请求一律通过 `@/composables/useFetch` 管理。**
2. 不得在 `.vue` 文件中直接调用 `fetch`、axios 或 `@/api/http` 的 `request`，也不得为同一请求另写一套 `loading`、`error`、`try / catch / finally` 状态逻辑。
3. 查询类请求通过 `deps` 自动触发；登录、创建、更新、删除等事件驱动的请求使用 `immediate: false`，由事件处理函数调用 `refetch`。
4. 修改已有页面或组件时，本次涉及的旧请求必须一并迁移到 `useFetch`；不要为了统一规范而大规模重写与当前任务无关的代码。
5. 新增或调整请求行为时，必须补充或更新相应测试，至少验证成功、失败和加载状态；涉及并发时还要验证旧请求不会覆盖新请求。

## 职责边界

请求代码按以下方向分层：

```text
.vue 页面 / 组件
  → useFetch（data、error、isLoading、refetch、竞态和作用域清理）
  → Store action 或 Service（业务参数、业务数据转换）
  → @/api/http（API 前缀、Token、JSON、响应拆包、异常转换）
  → fetch
```

以下底层代码不属于“页面绕过 useFetch”，可以继续直接返回 Promise：

- `src/api/http.ts` 等 HTTP 基础设施；
- `src/features/**/services/**` 等 API service；
- Pinia store 中封装业务请求的 action；
- 上述模块的单元测试。

**不要把 `useFetch` 移进 HTTP service、普通工具函数或 Pinia options action。** 它依赖 Vue effect scope，应在组件 `setup` 或有明确生命周期的 effect scope 中调用。组件需要调用 store action 时，也应由组件外层的 `useFetch` 包裹。

## 当前 API

实现位置：[src/composables/useFetch.ts](../../../src/composables/useFetch.ts)。

```ts
useFetch<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps?: WatchSource | WatchSource[],
  options?: { immediate?: boolean; debounce?: number },
)
```

返回：

- `data`：最近一次有效请求成功返回的数据，首次成功前为 `null`；刷新时保留旧数据；
- `error`：最近一次有效请求的异常，开始新请求时清空；
- `isLoading`：最新网络请求是否仍在进行，防抖等待期间不计入加载；
- `refetch`：手动请求函数，返回 `Promise<boolean>`；仅最新请求成功时返回 `true`，失败、过期或取消返回 `false`；
- `abort`：取消当前网络请求以及尚未执行的防抖请求，保留已有数据和异常。

`debounce` 单位为毫秒，只延迟 `deps` 触发的自动请求；首次请求和手动 `refetch` 始终立即执行，默认值为 `0`。

`refetch` 会捕获请求异常并写入 `error`，**不会继续 reject**。调用方在 `await refetch()` 后必须检查布尔返回值，确认返回 `true` 后再执行跳转、关闭弹窗等成功副作用。不能只检查 `error.value`，因为主动取消和过期请求不会写入 `error`，但也绝不能执行成功副作用。

`useFetch` 会在发起新请求、手动调用 `abort` 和组件作用域销毁时执行 `AbortController.abort()`。**fetcher 必须将 signal 传给 store / service，并最终传给 HTTP request 的 `signal` 选项**，否则只能忽略过期返回，不能真正中止网络请求。主动取消产生的 AbortError 不会写入 `error`。

## 标准用法

### 自动查询

```ts
import { ref } from 'vue'
import { useFetch } from '@/composables/useFetch'

const userId = ref(1)
const { data, error, isLoading, refetch, abort } = useFetch(
  (signal) => userService.getById(userId.value, signal),
  [userId],
)
```

初始化时自动请求，`userId` 变化后自动重新请求。请求参数必须在 `fetcher` 内读取，确保每次执行获取最新值。

监听 Props 时传入 getter，而不是普通数值：

```ts
const props = defineProps<{ userId: number }>()

const { data, error, isLoading } = useFetch(
  (signal) => userService.getById(props.userId, signal),
  () => props.userId,
)
```

多个依赖使用数组：

```ts
useFetch(
  (signal) => userService.search(props.keyword, props.page, signal),
  [() => props.keyword, () => props.page],
)
```

### 搜索防抖

```ts
const keyword = ref('')

const { data, error, isLoading, abort } = useFetch(
  (signal) => userService.search(keyword.value, signal),
  [keyword],
  { debounce: 300 },
)
```

连续输入只会在停止输入 300ms 后请求最新关键字。依赖变化时，旧网络请求会立即取消，新请求则等待防抖结束；再次变化会重置计时。手动 `refetch` 会清除待执行的防抖请求并立即请求，`abort` 则同时取消网络请求和待执行的防抖请求。

### 手动提交

```ts
const {
  error: submitError,
  isLoading: submitting,
  refetch: submit,
} = useFetch((signal) => authStore.login(form, signal), [], { immediate: false })

const handleSubmit = async () => {
  if (submitting.value) return
  if (!validate()) return

  const succeeded = await submit()
  if (!succeeded) return

  await router.replace('/')
}
```

项目中的完整参考：[LoginView.vue](../../../src/views/LoginView.vue)。

### 错误展示

可以基于 `error` 使用 `computed` 做业务异常映射，不要重新引入一套请求异常状态：

```ts
const errorMessage = computed(() => {
  if (!requestError.value) return ''
  return requestError.value instanceof ApiError
    ? requestError.value.message
    : '操作失败，请稍后重试'
})
```

## 禁止事项

- 禁止直接传 Promise：`useFetch(userService.getList())`。必须传工厂函数：`useFetch((signal) => userService.getList(signal))`。
- 禁止在 fetcher 中接收 `signal` 后不再向下传递；service 尚未支持时，应给 service / store action 增加可选 `AbortSignal` 参数并补测试。
- 禁止在组件中另行创建 `AbortController` 或搜索防抖定时器；取消和防抖统一由 `useFetch` 管理。
- 禁止在 `.vue` 中另行维护与同一请求重复的 `loading` / `error` 状态。
- 禁止用额外 `watch` 监听参数后手动调用请求；把参数交给 `useFetch` 的 `deps`。
- 禁止把普通值作为响应式依赖，例如 `[props.userId]`；应使用 `() => props.userId` 或对应 ref。
- 禁止把 `try / catch` 包裹 `refetch` 作为请求失败的唯一判断；请求异常已经进入 `error`，成功副作用应以 `refetch` 返回的布尔值为准。
- 禁止在组件中重复实现请求 ID、过期响应判断或卸载保护，这些逻辑由 `useFetch` 统一负责。
- 禁止因当前 API 不方便就绕过它。确需新能力时，先扩展公共 composable 并补测试，再继续业务开发。

## 能力扩展

当前已统一支持请求竞态处理、AbortController 真实取消和 deps 自动请求防抖。以下能力尚未内置；业务确有需要时，应集中扩展 `src/composables/useFetch.ts`，而不是在页面里各写一套：

- 失败重试、退避和超时；
- 请求缓存与跨组件去重；
- 轮询或节流；
- 更细的 `isValidating`、成功/失败回调等状态。

扩展时必须保持现有调用兼容，并补充对应测试。若评估后需要引入 TanStack Query 等服务端状态方案，应先获得用户同意，再制定统一迁移方案，不得与 `useFetch` 在同一功能中混用。

## 完成检查

1. 页面和组件是否全部通过 `useFetch` 发起本次涉及的请求？
2. `fetcher` 是否传入返回 Promise 的函数，并将 `signal` 逐层传给 HTTP request？
3. 自动查询的 `deps` 是否都是 ref、computed 或 getter？
4. 搜索输入是否使用 `debounce`，而不是在页面里另写定时器？
5. 手动请求是否设置 `immediate: false`，并根据 `await refetch()` 的布尔返回值阻止失败或取消后的成功副作用？
6. 是否仍存在重复的 loading、error、AbortController、防抖、竞态或卸载处理代码？
7. 是否更新成功、失败、加载、取消等适用场景的测试，并运行相关测试与 `pnpm type-check`？

可参考以下命令，按实际变更文件调整范围：

```bash
pnpm vitest run src/composables/__tests__/useFetch.spec.ts
pnpm type-check
```
