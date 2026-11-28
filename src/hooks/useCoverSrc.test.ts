import { renderHook } from '@testing-library/react'
import { useCoverSrc } from './useCoverSrc'

jest.mock('./useRaBoxArt', () => ({ useRaBoxArt: (ids: number[]) => (ids.includes(7) ? { 7: 'https://ra/box.png' } : {}) }))

const read = (game: Parameters<typeof useCoverSrc>[0]) => renderHook(() => useCoverSrc(game)).result.current

describe('useCoverSrc', () => {
  it('reads RA\'s box art, then its icon', () => {
    expect(read({ source: 'ra', id: 7, iconUrl: 'https://ra/icon.png' })).toBe('https://ra/box.png')
    expect(read({ source: 'ra', id: 8, iconUrl: 'https://ra/icon.png' })).toBe('https://ra/icon.png')
  })

  it('reads Steam\'s portrait, and PSN\'s own art', () => {
    expect(read({ source: 'steam', id: 620 })).toContain('620')
    expect(read({ source: 'psn', id: 1, iconUrl: 'https://psn/a.png' })).toBe('https://psn/a.png')
  })

  it('is null without a game or a picture', () => {
    expect(read(undefined)).toBeNull()
    expect(read({ source: 'psn', id: 2 })).toBeNull()
  })
})
