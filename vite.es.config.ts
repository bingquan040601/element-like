// ES Module 格式的组件库打包配置。
// 产物：dist/es/element-like.js + 独立 composables/utils 子入口 + style.css。
// 子入口不经过组件 bundle，供使用方按需引入通用能力且不加载组件全局样式。
// 解决的问题：ES 产物必须把运行时对等依赖（vue、fontawesome）标记为 external，
// 由使用方自行安装，否则会出现「库内嵌一份 Vue」导致的实例/上下文不一致问题。
import { fileURLToPath, URL } from 'node:url'
import { resolve, dirname } from 'node:path'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { productionMinify } from './vite.config.shared.ts'

const __dirname = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // 组件库打包不需要复制 public 目录（演示应用才有静态资源）
  publicDir: false,
  build: {
    outDir: 'dist/es',
    lib: {
      entry: {
        'element-like': resolve(__dirname, 'src/bundle.ts'),
        composables: resolve(__dirname, 'src/composables/index.ts'),
        utils: resolve(__dirname, 'src/utils/index.ts'),
      },
      name: 'ElementLike',
      fileName: (_format, entryName) => `${entryName}.js`,
      // 显式固定 CSS 产物名为 style.css：与 package.json exports 中的
      // "./style.css" 路径（dist/style.css / dist/umd/style.css）保持一致
      cssFileName: 'style',
      formats: ['es'],
    },
    minify: 'oxc',
    cssMinify: 'lightningcss',
    sourcemap: false,
    rolldownOptions: {
      external: [
        'vue',
        '@fortawesome/fontawesome-svg-core',
        '@fortawesome/free-solid-svg-icons',
        '@fortawesome/vue-fontawesome',
      ],
      output: {
        // 覆盖 ES 库默认的 codegen: false，同时压缩空格并保留 PURE 注释。
        minify: productionMinify,
      },
    },
  },
})
