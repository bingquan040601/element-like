// Table 组件的按需安装入口；样式由组件库统一入口聚合。
import { withInstall } from '../withInstall'
import Table from './Table.vue'

export default /* @__PURE__ */ withInstall(Table)
export type * from './props'
