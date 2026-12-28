# element-like

一个仿 Element UI / Element Plus 的 Vue 3 组件库：从零封装常用 UI 组件，配套设计 token 体系、组件文档与单元测试。支持 npm 安装全量/按需注册，也支持 CDN `<script>` 直引。

**在线预览**：[https://xiaoquan-test.xyz/element-like/](https://xiaoquan-test.xyz/element-like/)，可直接体验各组件的交互效果。

## 安装

需要 **Vue** `^3.5.0`（peerDependency，由使用方自行安装）：

```sh
pnpm add element-like
```

## 快速上手

### 全量注册（推荐，对齐 element-ui 的 `Vue.use(ElementUI)`）

```ts
import { createApp } from 'vue'
import ElementLike from 'element-like'
import 'element-like/style.css'
import App from './App.vue'

const app = createApp(App)
app.use(ElementLike)
app.mount('#app')
```

模板中直接使用小写标签，无需 import 组件：

```vue
<template>
  <el-like-button type="primary" icon="paper-plane">发送</el-like-button>
  <el-like-button type="success" icon="check">完成</el-like-button>
</template>
```

### 按需注册（对齐 element-plus，tree-shaking）

具名导出为 PascalCase，`app.use` 单独注册，未用到的组件由构建工具摇树掉：

```ts
import { ElLikeButton, ElLikeIcon } from 'element-like'
import 'element-like/style.css'

app.use(ElLikeButton)
app.use(ElLikeIcon)
```

两种方式的模板写法完全一致；按需场景下 Button 的 `icon` 属性需要同时注册 `ElLikeIcon` 才生效。

### Composables 与工具函数

通用组合式函数和工具函数通过独立子路径导出，不会引入组件根入口的全局样式：

```ts
import { useFetch } from 'element-like/composables'
import type { UseFetchOptions, UseFetchResult } from 'element-like/composables'
import { createAsyncCallback, debounce, getPath, throttle, toPath } from 'element-like/utils'

const record = { user: { names: ['Alice'] } }
getPath(record, 'user.names[0]') // 'Alice'
toPath('user.names[0]') // ['user', 'names', '0']
```

`useFetch` 提供自动/手动请求、取消、防抖与竞态处理；工具入口提供路径读取、防抖节流和基于闭包隔离状态的异步回调工厂。只新增组件专属内部工具时，不应登记到这些公共入口。

CDN `<script>` 直引、图标机制、TypeScript 支持与常见问题等完整接入说明见 [docs/usage.md](docs/usage.md)。

## 组件列表

组件以 `ElLike-` 前缀全局注册（与 Element Plus 的 `app.use` 消费方式对齐），模板中使用小写标签 `<el-like-button>`，无需 import；按需导入的具名导出为 PascalCase（`import { ElLikeButton } from 'element-like'`，对齐 Element Plus 的 `ElButton`），导入名与模板标签一一对应。每个组件的详细用法与 API 见其目录下的 README。

- ✅ **Icon 图标** —— 对 font-awesome 的二次封装，详见 [src/components/Icon/README.md](src/components/Icon/README.md)
- ✅ **Button 按钮** —— 支持主题、尺寸、图标及加载状态，详见 [src/components/Button/README.md](src/components/Button/README.md)
- ✅ **Card 卡片** —— 支持图片、尺寸、摘要及内容插槽，详见 [src/components/Card/README.md](src/components/Card/README.md)
- ✅ **Tabs 标签页** —— 含 TabPane，支持无白屏交错过渡、自定义标签、禁用项与键盘导航，详见 [src/components/Tabs/README.md](src/components/Tabs/README.md)
- ✅ **Dialog 对话框** —— 支持受控显示、自定义内容及关闭配置，详见 [src/components/Dialog/README.md](src/components/Dialog/README.md)
- ✅ **Pager 分页** —— 支持受控当前页、页码窗口折叠与省略号快速跳转，详见 [src/components/Pager/README.md](src/components/Pager/README.md)
- ✅ **Collapse 折叠面板** —— 含 CollapseItem，支持手风琴模式、自定义标题与禁用面板，详见 [src/components/Collapse/README.md](src/components/Collapse/README.md)
- ✅ **Tooltip 文字提示** —— 支持 hover / click / focus 三种触发方式、延时与手动控制、自动翻转定位，详见 [src/components/Tooltip/README.md](src/components/Tooltip/README.md)
- ✅ **Dropdown 下拉菜单** —— 复用 Tooltip 的显示/定位机制，选择条目触发 select 事件，详见 [src/components/Dropdown/README.md](src/components/Dropdown/README.md)
- ✅ **VirtualList 虚拟列表** —— 支持动态行高、高度缓存与滚动定位，详见 [src/components/VirtualList/README.md](src/components/VirtualList/README.md)
- ✅ **Cascader 级联选择器** —— 支持单选、多选、任意级选择、搜索与懒加载，详见 [src/components/Cascader/README.md](src/components/Cascader/README.md)
- ✅ **CountUp 数字滚动** —— 支持缓动、数字格式化、视口触发及暂停续播控制，详见 [src/components/CountUp/README.md](src/components/CountUp/README.md)
- ✅ **StaggerList 交错列表** —— 支持列表容器与卡片依次入场、自定义节奏及作用域插槽，详见 [src/components/StaggerList/README.md](src/components/StaggerList/README.md)
- ✅ **Table 数据表格** —— 支持排序、筛选、分页、选择、树形数据、展开行与固定列，详见 [src/components/Table/README.md](src/components/Table/README.md)

各组件的示例页（`src/views/*View.vue`）已接入路由，除在开发服务器中预览外，也可通过上文的在线预览地址直接体验。

## 开发

### 技术栈

- **Vue 3** + **TypeScript** + **Vite**（支持 JSX/TSX）
- **SCSS** 设计 token 体系（CSS 自定义属性，命名对齐 Element Plus 的 `--el-*`）
- **Vitest** + @vue/test-utils + jsdom（单元测试）
- **oxlint** + **ESLint** + **Prettier**（双 linter 依次自动修复，格式化由 Prettier 负责）
- 图标基于 font-awesome 二次封装

### 环境要求

- Node.js `^22.18.0 || >=24.12.0`
- 包管理器：**pnpm**

### 常用命令

```sh
pnpm install     # 安装依赖
pnpm dev         # 启动开发服务器（组件示例页）
pnpm build       # 类型检查 + 生产构建（并行）
pnpm build:lib   # 组件库打包（ES + UMD 双格式 + 样式产物）
pnpm vitest run  # 一次性运行单元测试（pnpm test:unit 为 watch 模式）
pnpm lint        # oxlint + ESLint 依次自动修复
pnpm format      # Prettier 格式化（只覆盖 src/）
```

### 组件库打包

组件库支持以 npm 包形式发布（ES + UMD 双格式，含样式产物）。打包体系、依赖分层策略与日常维护约定（增删组件、调整依赖时的联动修改点）详见 [docs/packaging.md](docs/packaging.md)。

### 目录结构

```text
src/
├── components/      # 组件库源码（每个组件一个目录，内含组件、props 定义与 README）
│   └── Icon/
├── composables/     # 通用组合式函数及 element-like/composables 公共入口
├── utils/           # 无 Vue 依赖的通用工具及 element-like/utils 公共入口
├── views/           # 组件示例页（开发预览用，按组件一一对应）
├── styles/          # 设计 token（vars.scss）+ 全局重置（reset.scss），详见其 README
├── router/          # 示例页路由（meta.label 驱动导航，增删组件页自动同步）
└── __tests__/       # 单元测试
```

### 开发约定

- **样式**：组件样式一律通过 `var(--el-*)` 消费设计 token，禁止手写色值；token 体系的设计决策见 [src/styles/README.md](src/styles/README.md)
- **路径别名**：`@/*` → `./src/*`，优先使用别名而非深层相对导入
- **提交信息**：遵循 Conventional Commits (Angular) 规范，subject 用中文、动词开头
