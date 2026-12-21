import { describe, expect, it } from 'vitest'
import { range } from './array'

describe('range', () => {
  it('returns 0..n-1 for positive length', () => {
    expect(range(4)).toEqual([0, 1, 2, 3])
  })

  it('returns empty for zero', () => {
    expect(range(0)).toEqual([])
  })
})
