// 将手写公共类型声明拷贝到 package.json exports 指向的位置。组件根入口的 ES 与
// UMD 共用 bundle.d.ts；composables/utils 是独立 ESM 子路径，仅复制到 dist/es。
// 用 Node 原生 fs 实现而非第三方 CLI，避免为此引入额外依赖（跨平台行为一致）。
import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const base = resolve(fileURLToPath(import.meta.url), '..', '..')

const declarations = [
  {
    source: 'src/bundle.d.ts',
    targets: ['dist/es/bundle.d.ts', 'dist/umd/bundle.d.ts'],
  },
  {
    source: 'src/composables/index.d.ts',
    targets: ['dist/es/composables.d.ts'],
  },
  {
    source: 'src/utils/index.d.ts',
    targets: ['dist/es/utils.d.ts'],
  },
]

for (const { source, targets } of declarations) {
  for (const target of targets) {
    copyFileSync(resolve(base, source), resolve(base, target))
    console.log(`✔ ${source} -> ${target}`)
  }
}
