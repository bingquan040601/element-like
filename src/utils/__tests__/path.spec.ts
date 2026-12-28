import { describe, expect, it } from 'vitest'
import { getPath, toPath } from '../index'

describe('path utils', () => {
  it('reads simple, array and quoted nested paths', () => {
    const record = { a: [{ b: { c: 1 } }], 'x.y': { z: 2 }, list: [{ value: 3 }] }

    expect(getPath(record, 'a[0].b.c')).toBe(1)
    expect(getPath(record, '["x.y"].z')).toBe(2)
    expect(getPath(record, "list['0'].value")).toBe(3)
    expect(getPath(record, 'a[2].b')).toBeUndefined()
    expect(getPath(record)).toBeUndefined()
    expect(toPath('a[0].b')).toEqual(['a', '0', 'b'])
  })

  it('returns undefined when an intermediate value is null or primitive', () => {
    expect(getPath({ user: null }, 'user.name')).toBeUndefined()
    expect(getPath({ user: { name: 'Alice' } }, 'user.name.length')).toBeUndefined()
  })

  it('does not expose the cached path array to callers', () => {
    const segments = toPath('user.name')
    segments[0] = 'changed'

    expect(toPath('user.name')).toEqual(['user', 'name'])
    expect(getPath({ user: { name: 'Alice' } }, 'user.name')).toBe('Alice')
  })
})
