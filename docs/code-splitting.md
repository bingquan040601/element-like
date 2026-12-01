# 四维加载拆分方案

本文记录演示站当前采用的四维加载拆分方案：路由页面、业务组件、公共依赖和公共布局。目标是减少首屏无关代码，同时保留全局组件模板写法和组件库原有公开行为。

> 核心原则：动态 `import()` 决定“什么时候加载”，`codeSplitting` 决定“代码放进哪个产物文件”。拆分文件不等于延迟加载，压缩也不等于按需加载。

## 总览

| 维度     | 实现位置                     | 加载或分组方式                             | 主要目的                       |
| -------- | ---------------------------- | ------------------------------------------ | ------------------------------ |
| 路由页面 | `src/router/index.ts`        | 路由组件使用动态 `import()`                | 进入对应路由时才加载页面       |
| 业务组件 | `src/site.ts`                | `defineAsyncComponent()` + 动态 `import()` | 组件首次真正渲染时才加载       |
| 公共依赖 | `vite.config.ts`             | Rolldown `codeSplitting.groups`            | 稳定依赖独立缓存，减少重复打包 |
| 公共布局 | `src/App.vue`、`src/main.ts` | 异步 `UserMenu` + 等待首次路由就绪         | 避免登录页加载用户菜单和弹窗   |

## 1. 路由页面：按访问目标加载

路由中的页面组件使用动态导入：

```ts
{
  path: '/table',
  name: 'table',
  component: () => import('@/views/TableView.vue'),
}
```

加载逻辑：

```text
访问 /login → 加载 LoginView.vue
访问 /table → 加载 TableView.vue
访问 /card  → 加载 CardView.vue
```

路由导航发生时，Vue Router 才执行对应的 `import()`。未访问的页面不会执行页面模块，已访问页面则复用模块加载结果。

### 注意事项

- 页面内部静态导入的模块会作为该页面的依赖一起参与构建。
- 如果多个页面共享同一段代码，Rolldown 可能把它提取为公共 chunk，而不是在每个页面中重复存放。
- 生产环境的一个页面可能对应多个请求，这是页面、共享依赖和组件拆包共同作用的结果。

## 2. 业务组件：全量注册，首次渲染时加载

组件库完整入口 `src/bundle.ts` 保持不变；演示站使用独立的 `src/site.ts`。

### 不使用静态全量导入

```ts
// 静态导入会让组件代码进入首屏依赖图
import ElLikeCard from './components/Card'
```

### 注册异步加载器

```ts
const componentLoaders: Record<string, AsyncComponentLoader> = {
  Card: () => import('./components/Card/Card.vue'),
  Table: () => import('./components/Table/Table.vue'),
  Button: () => import('./components/Button/Button.vue'),
  // 其他组件……
}
```

安装插件时，只创建异步组件并注册全局名称：

```ts
for (const [name, loader] of Object.entries(componentLoaders)) {
  const component = defineAsyncComponent(loader)
  app.component(`ElLike-${name}`, component)
  app.component(`ElLike${name}`, component)
}
```

因此：

```ts
app.use(SiteComponents)
```

表示“注册全部组件的加载方式”，不表示“立即下载全部组件”。

以 Table 为例：

```text
TableView.vue 开始渲染
  ↓
遇到 <el-like-table>
  ↓
执行 Table 的动态加载器
  ↓
加载 Table.vue
  ↓
加载 TableFilter、TablePagination、Pager 等静态依赖
```

组件一旦加载完成，后续路由切换会复用结果，不会因为反复进入页面而重复执行网络下载。

### 组件依赖的拆分规则

- 组件内部静态导入的依赖可能进入同一 chunk。
- 被多个异步入口共享的依赖可能被自动提取为独立 chunk。
- `props-*.js` 等小文件通常是共享的 props 或工具模块，不是额外的一套组件。
- 同名的小型 facade 文件可能只负责 re-export，与实际实现文件配合，不代表完整组件被打包了两次。

## 3. 公共依赖：独立分组与长期缓存

`vite.config.ts` 使用 Rolldown 的 `codeSplitting.groups`：

```ts
codeSplitting: {
  groups: [
    {
      name: 'fontawesome',
      test: /node_modules[\\/]@fortawesome[\\/]/,
      priority: 20,
    },
    {
      name: 'vue-vendor',
      test: /node_modules[\\/](?:@vue|vue|vue-router|pinia)[\\/]/,
      priority: 10,
    },
  ],
}
```

主要产物：

```text
vue-vendor-*.js
├── Vue
├── Vue Router
└── Pinia

fontawesome-*.js
├── FontAwesome 运行时
└── 演示站实际使用的图标
```

这样分组的价值在于：业务代码更新时，只要公共依赖及其内容不变，产物 hash 就可以保持稳定，浏览器能够继续复用缓存。

### `modulepreload` 与按需加载的区别

入口仍然静态使用 Vue、Pinia、图标和鉴权模块，因此生产 HTML 会通过 `modulepreload` 并行预加载这些首屏必需依赖：

```html
<link rel="modulepreload" href="/assets/vue-vendor-*.js" />
```

所以公共依赖“独立拆包”不代表“延后到路由切换时加载”。它主要解决缓存和依赖组织问题；页面和业务组件的动态导入才负责控制加载时机。

## 4. 公共布局：登录页不加载用户菜单

`src/App.vue` 中的 `UserMenu` 使用异步组件：

```ts
const UserMenu = defineAsyncComponent(() => import('@/features/auth/components/UserMenu.vue'))
```

blank 布局只渲染当前路由页面：

```vue
<RouterView v-if="isBlankLayout" />
```

登录页使用 blank 布局，不渲染 `UserMenu`，因此不会连带加载：

- `UserMenu.vue`
- `ChangePasswordDialog.vue`
- `ProfileDialog.vue`
- 仅由这些模块引入的其他依赖

登录成功进入普通布局后，用户菜单才会执行异步加载。

### 为什么必须等待路由就绪

`src/main.ts` 在挂载前等待首次导航完成：

```ts
await router.isReady()
app.mount('#app')
```

如果过早挂载，初始路由的 meta 可能尚未就绪，登录页可能短暂落入默认布局，从而误触发用户菜单加载。等待 `router.isReady()` 可以保证首次渲染使用正确的布局。

### 登录页仍然需要的组件

登录页实际使用了 `Tooltip`、`Button`，而 Button 内部依赖 `Icon`，所以这些组件在登录页加载属于正常行为，不应为了降低请求数而移除真实功能。

## 加载流程示例

### 首次访问登录页

```text
入口
├── Vue / Router / Pinia 等首屏基础依赖
├── 鉴权与精简后的图标依赖
├── LoginView
│   ├── AuthPageLayout
│   ├── AuthFormField
│   ├── Tooltip
│   └── Button → Icon
└── 不加载 UserMenu 及其弹窗
```

### 登录后进入 Table 页面

```text
普通布局首次渲染
├── 加载 UserMenu 及其依赖
└── 加载 TableView
    └── 首次渲染 Table 时加载 Table 及其内部分页、筛选依赖
```

### 再次返回 Table 页面

```text
复用已加载的路由、组件和公共依赖
```

Network 面板若开启 Keep log，会继续显示之前的请求；判断某次路由切换加载了什么，应在切换前手动清空记录。

## CSS 与压缩的边界

这四维方案主要解决 JavaScript 的加载和缓存问题，还需要与以下机制区分：

- 异步页面或组件的 SFC 样式可由 Vite 提取为相应 CSS 产物。
- `src/styles/index.scss` 中的设计 token、reset 和组件公共样式仍由入口统一加载。
- Oxc 和 Lightning CSS 负责压缩代码，不负责决定加载时机。
- `vite-plugin-compression2` 生成 `.br`、`.gz` 旁文件，负责减少传输体积，不代表代码被按需加载。
- 静态压缩需要 Nginx、CDN 或静态服务器根据 `Accept-Encoding` 正确返回，并设置对应的 `Content-Encoding`。

## 新增页面或组件时的维护清单

1. 在 `src/router/index.ts` 中使用动态 `import()` 注册页面。
2. 在组件库完整入口 `src/bundle.ts` 中登记组件，保持公开全量安装能力。
3. 在演示站入口 `src/site.ts` 的 `componentLoaders` 中登记异步加载器。
4. 如果演示页新增图标，在 `siteIcons` 中只添加实际使用的图标，避免重新引入完整图标集。
5. 如果新增公共布局组件，确认 blank 页面是否需要它；不需要时避免静态导入。
6. 执行 `pnpm build:site`、`pnpm vitest run` 和 `pnpm lint`，并在浏览器 Network 中验证实际加载时机。
7. 关注产物中是否出现过多极小 chunk；如果请求开销明显，应优先合并强关联的小模块，而不是恢复全量整包。

## 当前方案的取舍

- 优点：首屏代码更少、页面职责更清晰、公共依赖更容易长期缓存。
- 成本：生产请求数量可能增加，共享模块和 facade 可能产生较小的额外文件。
- 适用环境：HTTP/2、HTTP/3 能更好地发挥多路复用优势；HTTP/1.1 或高延迟环境需要特别关注小 chunk 数量。
- 优化原则：同时评估传输总量、请求开销、缓存命中和真实页面指标，不以“文件越少”或“文件越多”作为单一目标。

构建体积、STAR 汇报和量化数据见 [构建与按需加载优化汇报](./build-optimization-report.md)。
