// 演示站专用组件安装入口：组件库的全量入口仍由 src/bundle.ts 提供。
// 与组件库不同，演示站的图标名称在开发时即可确定，只注册实际使用的图标，
// 避免 app.use(ElementLike) 把整套 FontAwesome Solid 图标打进首屏。
import { library } from '@fortawesome/fontawesome-svg-core'
import {
  faAngleDown,
  faAngleRight,
  faArrowTrendUp,
  faArrowUp,
  faBell,
  faBookOpen,
  faCamera,
  faCheck,
  faCircleCheck,
  faCircleInfo,
  faCircleNotch,
  faCircleXmark,
  faDownload,
  faGear,
  faHandPointer,
  faHeart,
  faKey,
  faMugHot,
  faPaperPlane,
  faPenToSquare,
  faRightFromBracket,
  faSpinner,
  faStar,
  faTrash,
  faTrashCan,
  faUser,
  faUserSecret,
  faXmark,
} from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { defineAsyncComponent, type App, type AsyncComponentLoader } from 'vue'

// 仅注册异步加载器，不在首屏静态导入组件。组件首次渲染时，Vue 才执行对应
// dynamic import；同名别名共享同一个加载器与组件实例，避免重复请求。
const componentLoaders: Record<string, AsyncComponentLoader> = {
  Icon: () => import('./components/Icon/Icon.vue'),
  Button: () => import('./components/Button/Button.vue'),
  Input: () => import('./components/Input/Input.vue'),
  Tabs: () => import('./components/Tabs/Tabs.vue'),
  TabPane: () => import('./components/TabPane/TabPane.vue'),
  Card: () => import('./components/Card/Card.vue'),
  Dialog: () => import('./components/Dialog/Dialog.vue'),
  Pager: () => import('./components/Pager/Pager.vue'),
  Collapse: () => import('./components/Collapse/Collapse.vue'),
  CollapseItem: () => import('./components/CollapseItem/CollapseItem.vue'),
  Tooltip: () => import('./components/Tooltip/Tooltip.vue'),
  Dropdown: () => import('./components/Dropdown/Dropdown.vue'),
  VirtualList: () => import('./components/VirtualList/VirtualList.vue'),
  Cascader: () => import('./components/Cascader/Cascader.vue'),
  CountUp: () => import('./components/CountUp/CountUp.vue'),
  StaggerList: () => import('./components/StaggerList/StaggerList.vue'),
  Table: () => import('./components/Table/Table.vue'),
}

// 新增演示图标时在此登记；新增组件时需与 src/bundle.ts 的组件清单一并维护。
const siteIcons = [
  faAngleDown,
  faAngleRight,
  faArrowTrendUp,
  faArrowUp,
  faBell,
  faBookOpen,
  faCamera,
  faCheck,
  faCircleCheck,
  faCircleInfo,
  faCircleNotch,
  faCircleXmark,
  faDownload,
  faGear,
  faHandPointer,
  faHeart,
  faKey,
  faMugHot,
  faPaperPlane,
  faPenToSquare,
  faRightFromBracket,
  faSpinner,
  faStar,
  faTrash,
  faTrashCan,
  faUser,
  faUserSecret,
  faXmark,
]

const install = (app: App) => {
  library.add(...siteIcons)
  if (!app.component('font-awesome-icon')) {
    app.component('font-awesome-icon', FontAwesomeIcon)
  }

  for (const [name, loader] of Object.entries(componentLoaders)) {
    const component = defineAsyncComponent(loader)
    app.component(`ElLike-${name}`, component)
    app.component(`ElLike${name}`, component)
  }
}

export default { install }
