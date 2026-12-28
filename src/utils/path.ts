const pathCache = new Map<string, string[]>()

const parsePath = (path: string): string[] => {
  const cached = pathCache.get(path)
  if (cached) return cached

  const result: string[] = []
  const segmentPattern = /[^.[\]]+|\[(?:'([^']*)'|"([^"]*)"|([^\]]+))\]/g
  for (const match of path.matchAll(segmentPattern)) {
    result.push(match[1] ?? match[2] ?? match[3] ?? match[0])
  }
  pathCache.set(path, result)
  return result
}

/** 将 a[0].b、c["d"] 等路径转为属性片段；每次返回新数组，避免调用方修改内部缓存。 */
export const toPath = (path: string): string[] => [...parsePath(path)]

/** 按属性路径读取值；路径为空或中途遇到空值、非对象时返回 undefined。 */
export const getPath = (record: object, path?: string): unknown => {
  if (!path) return undefined
  let current: unknown = record
  for (const segment of parsePath(path)) {
    if ((typeof current !== 'object' && typeof current !== 'function') || current === null) {
      return undefined
    }
    current = (current as Record<string, unknown>)[segment]
  }
  return current
}
