// 站点与组件库共用的生产压缩选项。
// 不启用 mangleProps：Vue props、组件 expose 与 DOM API 都依赖稳定的属性名。
export const productionMinify = {
  compress: {
    dropConsole: true,
    dropDebugger: true,
  },
  mangle: {
    toplevel: true,
  },
  codegen: {
    removeWhitespace: true,
  },
}
