import { describe, expect, it } from 'vitest'
import { toAssetSrc } from './image'

describe('toAssetSrc', () => {
  it('returns the string when given a plain string asset', () => {
    expect(toAssetSrc('/foo.png')).toBe('/foo.png')
  })

  it('returns asset.src when given an object asset', () => {
    expect(toAssetSrc({ src: '/bar.svg' })).toBe('/bar.svg')
  })

  it('handles empty strings', () => {
    expect(toAssetSrc('')).toBe('')
    expect(toAssetSrc({ src: '' })).toBe('')
  })
})
