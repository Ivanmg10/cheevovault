import { renderHook } from '@testing-library/react'
import { useCoverTint } from './useCoverTint'
import { useImageTint } from './useImageTint'

jest.mock('./useImageTint', () => ({ useImageTint: jest.fn(() => 'tint') }))
jest.mock('./useRaBoxArt', () => ({ useRaBoxArt: (ids: number[]) => (ids.includes(7) ? { 7: 'https://ra/box.png' } : {}) }))

const read = (game: Parameters<typeof useCoverTint>[0]) => {
  renderHook(() => useCoverTint(game))
  return (useImageTint as jest.Mock).mock.calls.at(-1)![0]
}

describe('useCoverTint', () => {
  it('reads RA\'s box art, then its icon', () => {
    expect(read({ source: 'ra', id: 7, iconUrl: 'https://ra/icon.png' })).toBe('https://ra/box.png')
    expect(read({ source: 'ra', id: 8, iconUrl: 'https://ra/icon.png' })).toBe('https://ra/icon.png')
  })

  it('reads Steam\'s portrait, and PSN\'s own art', () => {
    expect(read({ source: 'steam', id: 620 })).toContain('620')
    expect(read({ source: 'psn', id: 1, iconUrl: 'https://psn/a.png' })).toBe('https://psn/a.png')
  })

  it('reads nothing without a game', () => {
    expect(read(undefined)).toBeNull()
  })
})
