<template>
  <div class="component-doc">
    <aside class="component-doc__sidebar">
      <div class="component-doc__sidebar-title">组件使用文档</div>
      <nav aria-label="组件使用文档">
        <RouterLink
          v-for="name in componentNames"
          :key="name"
          class="component-doc__sidebar-link"
          :class="{ 'is-active': name === componentName }"
          :to="{ name: 'component-doc', params: { componentName: name } }"
          :aria-current="name === componentName ? 'page' : undefined"
        >
          {{ name }}
        </RouterLink>
      </nav>
    </aside>

    <main class="component-doc__content">
      <label class="component-doc__mobile-nav">
        <span>切换使用文档</span>
        <select
          class="component-doc__mobile-select"
          :value="componentName"
          @change="handleDocumentChange"
        >
          <option v-for="name in componentNames" :key="name" :value="name">
            {{ name }}
          </option>
        </select>
      </label>

      <div class="component-doc__toolbar">
        <RouterLink class="component-doc__back" :to="demoRoute">
          <span aria-hidden="true">←</span>
          返回组件示例
        </RouterLink>
        <span class="component-doc__source">{{ componentName }}/{{ documentFile }}</span>
      </div>

      <article
        v-if="source"
        class="component-doc__body markdown-body"
        v-html="renderedMarkdown"
      ></article>

      <div v-else class="component-doc__empty" role="status">
        <h1>未找到使用文档</h1>
        <p>
          没有找到 <code>{{ componentName }}/{{ documentFile }}</code
          >，请检查组件目录和文件名。
        </p>
        <RouterLink class="el-like-button el-like-button--primary" to="/">
          返回组件列表
        </RouterLink>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import plaintext from 'highlight.js/lib/languages/plaintext'
import scss from 'highlight.js/lib/languages/scss'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import MarkdownIt from 'markdown-it'
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import 'highlight.js/styles/github.css'

const props = defineProps<{
  componentName: string
  documentName?: string
}>()

const router = useRouter()

// 文档路由本身按需加载，因此这些原文不会进入组件示例页的首屏包。
// eager 让文档在路由组件加载后即可同步渲染，无需重复维护请求状态。
const componentDocuments = import.meta.glob('../components/*/*.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

const componentNames = Object.keys(componentDocuments)
  .map((path) => /^\.\.\/components\/([^/]+)\/README\.md$/.exec(path)?.[1])
  .filter((name): name is string => name !== undefined)
  .sort((a, b) => a.localeCompare(b))

const documentFileName = computed(() => props.documentName || 'README')
const documentFile = computed(() => `${documentFileName.value}.md`)
const documentPath = computed(() => `../components/${props.componentName}/${documentFile.value}`)
const source = computed(() => componentDocuments[documentPath.value])

const demoRoute = computed(() => {
  const routeName = props.componentName.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
  return router.hasRoute(routeName) ? { name: routeName } : '/'
})

const handleDocumentChange = (event: Event) => {
  const componentName = (event.target as HTMLSelectElement).value
  void router.push({ name: 'component-doc', params: { componentName } })
}

// 只打包文档常用的语言，避免全量 highlight.js 增大文档路由体积。
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('css', css)
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('json', json)
hljs.registerLanguage('plaintext', plaintext)
hljs.registerLanguage('scss', scss)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('xml', xml)
hljs.registerAliases('vue', { languageName: 'xml' })
hljs.registerAliases(['text', 'txt'], { languageName: 'plaintext' })

const highlightCode = (code: string, language: string) => {
  const languageName = language.trim().split(/\s+/)[0]?.toLowerCase() ?? ''
  if (!languageName || !hljs.getLanguage(languageName)) return ''

  try {
    const highlightedCode = hljs.highlight(code, {
      language: languageName,
      ignoreIllegals: true,
    }).value
    return `<pre class="hljs"><code class="hljs language-${languageName}">${highlightedCode}</code></pre>`
  } catch {
    // 单个代码块解析失败时回退到 markdown-it 的默认转义输出。
    return ''
  }
}

// html: false 会把 Markdown 中的原生 HTML 按文本处理，避免通过 v-html 注入页面。
const markdown = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
  highlight: highlightCode,
})

interface MarkdownEnvironment {
  headingSlugs: Map<string, number>
}

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}\-_ ]/gu, '')
    .replace(/\s+/g, '-')

markdown.renderer.rules.heading_open = (tokens, index, options, env, self) => {
  const headingText =
    tokens[index + 1]?.children
      ?.filter((token) => token.type === 'text' || token.type === 'code_inline')
      .map((token) => token.content)
      .join('') ?? ''
  const slug = slugify(headingText)
  const headingSlugs = (env as MarkdownEnvironment).headingSlugs

  if (slug) {
    const occurrence = headingSlugs.get(slug) ?? 0
    headingSlugs.set(slug, occurrence + 1)
    tokens[index]?.attrSet('id', occurrence === 0 ? slug : `${slug}-${occurrence}`)
  }

  return self.renderToken(tokens, index, options)
}

const resolveDocumentHref = (href: string) => {
  const siblingMatch = href.match(/^\.\.\/([^/]+)\/([^/]+)\.md(#.*)?$/)
  const localMatch = href.match(/^\.\/([^/]+)\.md(#.*)?$/)
  const targetComponent = siblingMatch?.[1] ?? props.componentName
  const targetDocument = siblingMatch?.[2] ?? localMatch?.[1]
  const hash = siblingMatch?.[3] ?? localMatch?.[2] ?? ''

  if (!targetDocument) return undefined
  const targetPath = `../components/${targetComponent}/${targetDocument}.md`
  if (!componentDocuments[targetPath]) return undefined

  return router.resolve({
    name: 'component-doc',
    params: {
      componentName: targetComponent,
      ...(targetDocument === 'README' ? {} : { documentName: targetDocument }),
    },
    hash,
  }).href
}

markdown.renderer.rules.link_open = (tokens, index, options, _env, self) => {
  const token = tokens[index]
  const href = token?.attrGet('href') ?? ''

  if (token) {
    const documentHref = resolveDocumentHref(href)
    if (documentHref) token.attrSet('href', documentHref)

    if (/^https?:\/\//i.test(href)) {
      token.attrSet('target', '_blank')
      token.attrSet('rel', 'noopener noreferrer')
    }
  }

  return self.renderToken(tokens, index, options)
}

const renderedMarkdown = computed(() =>
  source.value ? markdown.render(source.value, { headingSlugs: new Map<string, number>() }) : '',
)
</script>

<style scoped lang="scss">
.component-doc {
  display: grid;
  grid-template-columns: 180px minmax(0, 960px);
  justify-content: center;
  gap: 32px;
  box-sizing: border-box;
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: 32px 24px;

  &__sidebar {
    position: sticky;
    top: 32px;
    align-self: start;
    box-sizing: border-box;
    max-height: calc(100vh - 64px);
    padding-right: 16px;
    overflow-y: auto;
    border-right: 1px solid var(--el-border-color-lighter);
  }

  &__sidebar-title {
    margin-bottom: 12px;
    padding: 0 12px;
    color: var(--el-text-color-secondary);
    font-size: var(--el-font-size-small);
    font-weight: 600;
  }

  &__sidebar-link {
    display: block;
    padding: 8px 12px;
    border-radius: var(--el-border-radius-base);
    color: var(--el-text-color-regular);
    text-decoration: none;
    transition:
      color var(--el-transition-duration-fast),
      background-color var(--el-transition-duration-fast);

    & + & {
      margin-top: 2px;
    }

    &:hover,
    &:focus-visible {
      background-color: var(--el-fill-color-light);
      color: var(--el-color-primary);
    }

    &.is-active {
      background-color: var(--el-color-primary-light-9);
      color: var(--el-color-primary);
      font-weight: 600;
    }
  }

  &__content {
    min-width: 0;
  }

  &__mobile-nav {
    display: none;
  }

  &__toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 16px;
  }

  &__back {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--el-text-color-secondary);
    text-decoration: none;
    transition: color var(--el-transition-duration-fast);

    &:hover {
      color: var(--el-color-primary);
    }
  }

  &__source {
    color: var(--el-text-color-secondary);
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', monospace;
    font-size: var(--el-font-size-small);
  }

  &__body,
  &__empty {
    box-sizing: border-box;
    padding: 36px 44px;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--el-border-radius-base);
    background-color: var(--el-bg-color);
    box-shadow: 0 4px 18px rgb(0 0 0 / 4%);
  }

  &__empty {
    text-align: center;

    h1 {
      margin-top: 0;
      font-size: 24px;
    }

    p {
      margin: 16px 0 24px;
      color: var(--el-text-color-secondary);
    }

    a {
      text-decoration: none;
    }
  }
}

.markdown-body {
  color: var(--el-text-color-primary);
  font-size: var(--el-font-size-base);
  line-height: 1.75;
  overflow-wrap: break-word;

  :deep(h1),
  :deep(h2),
  :deep(h3),
  :deep(h4) {
    font-weight: 600;
    line-height: 1.35;
    scroll-margin-top: 80px;
  }

  :deep(h1) {
    margin: 0 0 24px;
    padding-bottom: 16px;
    border-bottom: 1px solid var(--el-border-color-lighter);
    font-size: 30px;
  }

  :deep(h2) {
    margin: 36px 0 16px;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--el-border-color-lighter);
    font-size: 22px;
  }

  :deep(h3) {
    margin: 28px 0 12px;
    font-size: 18px;
  }

  :deep(h4) {
    margin: 24px 0 12px;
    font-size: 16px;
  }

  :deep(p),
  :deep(ul),
  :deep(ol),
  :deep(blockquote),
  :deep(pre),
  :deep(table) {
    margin: 0 0 16px;
  }

  :deep(ul),
  :deep(ol) {
    padding-left: 26px;
  }

  :deep(li + li) {
    margin-top: 4px;
  }

  :deep(a) {
    color: var(--el-color-primary);
    text-decoration: none;

    &:hover {
      text-decoration: underline;
    }
  }

  :deep(code) {
    padding: 2px 5px;
    border-radius: var(--el-border-radius-base);
    background-color: var(--el-fill-color-light);
    color: var(--el-color-danger);
    font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', monospace;
    font-size: 0.9em;
  }

  :deep(pre) {
    box-sizing: border-box;
    padding: 16px 20px;
    overflow: auto;
    border: 1px solid var(--el-border-color-lighter);
    border-radius: var(--el-border-radius-base);
    background-color: var(--el-fill-color-lighter);
    line-height: 1.65;
    tab-size: 2;

    code {
      padding: 0;
      overflow: visible;
      border-radius: 0;
      background: none;
      color: var(--el-text-color-primary);
      font-size: var(--el-font-size-small);
      white-space: pre;
    }
  }

  :deep(blockquote) {
    padding: 4px 16px;
    border-left: 4px solid var(--el-color-primary-light-5);
    background-color: var(--el-color-primary-light-9);
    color: var(--el-text-color-secondary);

    > :last-child {
      margin-bottom: 0;
    }
  }

  :deep(table) {
    display: block;
    width: max-content;
    max-width: 100%;
    overflow-x: auto;
    border-spacing: 0;
    border-collapse: collapse;
  }

  :deep(th),
  :deep(td) {
    padding: 8px 14px;
    border: 1px solid var(--el-border-color-light);
    text-align: left;
    vertical-align: top;
  }

  :deep(th) {
    background-color: var(--el-fill-color-light);
    font-weight: 600;
  }

  :deep(tbody tr:nth-child(even)) {
    background-color: var(--el-fill-color-extra-light);
  }

  :deep(img) {
    max-width: 100%;
  }

  :deep(hr) {
    height: 1px;
    margin: 28px 0;
    border: 0;
    background-color: var(--el-border-color-lighter);
  }
}

@media (max-width: 900px) {
  .component-doc {
    display: block;
    max-width: 1008px;

    &__sidebar {
      display: none;
    }

    &__mobile-nav {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-bottom: 16px;
      color: var(--el-text-color-secondary);
      font-size: var(--el-font-size-small);
    }

    &__mobile-select {
      box-sizing: border-box;
      width: 100%;
      height: 36px;
      padding: 0 12px;
      border: var(--el-border);
      border-radius: var(--el-border-radius-base);
      outline: none;
      background-color: var(--el-bg-color);
      color: var(--el-text-color-primary);
      font: inherit;

      &:focus-visible {
        border-color: var(--el-color-primary);
        outline: 2px solid var(--el-color-primary-light-5);
        outline-offset: 1px;
      }
    }
  }
}

@media (max-width: 640px) {
  .component-doc {
    padding: 20px 12px;

    &__body,
    &__empty {
      padding: 24px 18px;
    }

    &__source {
      display: none;
    }
  }

  .markdown-body {
    :deep(h1) {
      font-size: 26px;
    }

    :deep(h2) {
      font-size: 20px;
    }
  }
}
</style>
