import { describe, expect, it } from 'vitest'
import { buildColumnModel, compareValues, getPath, toPath, toPositiveInteger } from '../utils'

describe('Table utils', () => {
  it('reads simple, array and quoted nested paths', () => {
    const record = { a: [{ b: { c: 1 } }], 'x.y': { z: 2 }, list: [{ value: 3 }] }

    expect(getPath(record, 'a[0].b.c')).toBe(1)
    expect(getPath(record, '["x.y"].z')).toBe(2)
    expect(getPath(record, "list['0'].value")).toBe(3)
    expect(getPath(record, 'a[2].b')).toBeUndefined()
    expect(getPath(record)).toBeUndefined()
    expect(toPath('a[0].b')).toEqual(['a', '0', 'b'])
  })

  it('builds leaf columns and grouped header metadata', () => {
    const model = buildColumnModel([
      { title: 'A', dataIndex: 'a' },
      {
        title: 'Group',
        children: [
          { title: 'B', dataIndex: 'b' },
          { title: 'Nested', children: [{ title: 'C', dataIndex: 'c' }] },
        ],
      },
    ])

    expect(model.depth).toBe(3)
    expect(model.leafColumns.map((column) => column.column.dataIndex)).toEqual(['a', 'b', 'c'])
    expect(model.headerRows[0]?.map((cell) => [cell.rowSpan, cell.colSpan])).toEqual([
      [3, 1],
      [1, 2],
    ])
    expect(model.headerRows[1]?.[1]).toEqual(expect.objectContaining({ rowSpan: 1, colSpan: 1 }))
  })

  it('compares values stably and normalizes pagination integers', () => {
    expect(compareValues(1, 2)).toBeLessThan(0)
    expect(compareValues('10', '2')).toBeGreaterThan(0)
    expect(compareValues(null, 1)).toBeGreaterThan(0)
    expect(compareValues(new Date(2024, 1, 1), new Date(2023, 1, 1))).toBeGreaterThan(0)
    expect(toPositiveInteger(2.9, 10)).toBe(2)
    expect(toPositiveInteger(0, 10)).toBe(10)
    expect(toPositiveInteger(Number.NaN, 10)).toBe(10)
  })
})
