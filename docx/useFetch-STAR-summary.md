# useFetch 异步请求封装与登录页应用（STAR 总结）

> 项目：element-like（Vue 3 + TypeScript）
>
> 日期：2026-12-01

## S — Situation（情境）

项目已经通过 `src/api/http.ts` 统一处理 API 前缀、Token、JSON 序列化、响应拆包和异常转换，但页面层仍需要自行管理异步请求状态。

以登录页为例，提交逻辑依赖 `submitting`、`errorMessage` 以及 `try / catch / finally` 来维护加载和错误状态。如果其他页面继续复制这套模式，会产生重复代码，也难以统一处理以下问题：

- 重新请求时旧数据被提前清空，导致界面闪烁；
- 多个请求并发时，旧请求可能覆盖新请求的结果；
- 组件卸载后，已完成的异步任务仍可能修改状态；
- 不同页面对加载、异常和手动重试的处理方式不一致。

因此，需要在不重复封装 HTTP 客户端的前提下，为页面提供通用的异步状态管理能力。

## T — Task（任务）

设计并实现一个符合 Vue 3 使用习惯的 `useFetch` composable，并将其应用到真实业务页面，目标包括：

1. 接收 `(signal: AbortSignal) => Promise<T>` 请求函数，而不是已经创建的 Promise，确保每次重试都会执行新的异步操作；
2. 提供 `data`、`error`、`isLoading`、`refetch` 和 `abort`；
3. 支持通过 `deps` 在依赖变化时自动重新请求，并通过 `debounce` 减少搜索输入产生的无效请求；
4. 支持 `immediate: false`，满足登录、提交表单等手动触发场景；
5. 统一处理异常、请求竞态、真实网络取消和组件卸载后的无效返回；
6. 接入登录页并向下传递 `AbortSignal`，同时保留原有的表单校验、记住密码和登录跳转行为；
7. 补充单元测试，并通过项目完整的测试、类型检查和构建验证。

## A — Action（行动）

### 1. 明确职责分层

新增 [useFetch.ts](../src/composables/useFetch.ts)，只负责页面层的异步状态和请求生命周期管理。Token、响应拆包及 API 异常仍由现有 HTTP 层处理，避免重复封装和职责混杂。

### 2. 实现通用请求状态

使用 `shallowRef` 保存请求数据与异常，使用 `ref` 保存加载状态。每次请求开始时清空旧异常，但保留已有数据；请求成功后再替换数据，从而减少刷新过程中的界面闪烁。

通过 `await fetcher(signal)` 同时捕获同步抛错和 Promise reject，并将非 `Error` 异常统一转换为 `Error`，让页面可以稳定读取 `error.message`。`refetch` 返回布尔值，只有最新请求真正成功才返回 `true`，避免调用方把失败、过期或主动取消误判为成功。

### 3. 处理自动请求、竞态、取消与防抖

使用 Vue `watch` 监听调用方传入的 `deps`，实现依赖变化后的自动请求；通过 `immediate` 控制是否在初始化时立即执行，通过 `debounce` 延迟依赖变化触发的请求。连续输入只会在停止输入后请求最新值，首次请求和手动 `refetch` 不受防抖延迟影响。

内部维护单调递增的请求 ID。只有最新有效请求才能修改数据、异常和加载状态，因此旧请求即使更晚返回，也不能覆盖新结果或提前关闭新请求的加载状态。

通过 `AbortController` 在重新请求、手动 `abort` 和组件作用域销毁时真正取消网络请求，并在 HTTP 层保留 AbortError，避免将其误报为网络故障。防抖等待期间也会清理旧定时器并取消不再需要的网络请求。

### 4. 接入登录页

在 [LoginView.vue](../src/views/LoginView.vue) 中使用手动模式：

```ts
const {
  error: loginError,
  isLoading: submitting,
  refetch: login,
} = useFetch((signal) => authStore.login(form, signal), [], { immediate: false })
```

将原有的 `submitting` 和登录异常状态交由 composable 管理，再通过 `computed` 将 `ApiError` 映射为后端提示，将其他异常映射为通用登录失败提示。登录 signal 会经 Store、AuthService 传递到 HTTP request。只有 `refetch` 返回 `true` 时才保存账号凭证并跳转，存储或路由异常仍保留原有页面提示行为。

### 5. 补充自动化测试

新增 [useFetch.spec.ts](../src/composables/__tests__/useFetch.spec.ts)，覆盖：

- 首次自动请求与依赖变化重新请求；
- 手动请求及刷新期间保留旧数据；
- 异常标准化与新请求开始时清空异常；
- 过期请求不能覆盖新数据或修改最新加载状态；
- 重新请求、手动取消和作用域销毁都会中止对应 AbortSignal；
- 主动取消不会产生错误状态，也不会继续执行登录成功后的跳转；
- 连续依赖变化经过防抖后只请求最新值；
- 防抖期间会取消旧网络请求，手动 `abort` 也会清除待执行定时器。

## R — Result（结果）

- 形成了可复用的 Vue 3 异步请求 composable，同时支持自动请求、手动提交、真实取消和搜索防抖；
- 登录页不再手动维护请求的 `try / catch / finally` 和加载状态，页面职责更加集中；
- 统一了数据保留、异常处理、竞态处理、网络取消和卸载保护，降低后续页面重复实现时出现状态错误的概率；
- 完整单元测试通过：**26 个测试文件、201 个测试全部通过**；
- `pnpm build`、类型检查以及变更文件的 oxlint、ESLint 检查均通过；
- 未改动已有的 `package.json` 工作区修改，变更围绕 composable、登录信号链路、测试和项目规范展开。

## 总结

本次实现的关键不是简单包装 `fetch`，而是将“具体请求”和“页面异步状态”解耦：请求函数负责产生 Promise，`useFetch` 负责加载、异常、重试、取消、防抖和竞态，HTTP 层继续负责接口协议与鉴权。通过这一分层，在保留现有业务行为的同时，为项目后续接入更多异步页面提供了统一基础。
