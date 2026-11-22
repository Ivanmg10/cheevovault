import { raPlaytimeMinutes } from './raPlaytime'

describe('raPlaytimeMinutes', () => {
  it('turns seconds into minutes (FireRed, 59 616 s, is about 16.6 h)', () => {
    expect(raPlaytimeMinutes(59_616)).toBe(994)
    expect(raPlaytimeMinutes(3_600)).toBe(60)
  })

  it('passes 0 through as 0', () => {
    expect(raPlaytimeMinutes(0)).toBe(0)
  })

  it('is null for a missing value, a non-number or a negative', () => {
    for (const v of [undefined, null, '3600', NaN, Infinity, -1]) expect(raPlaytimeMinutes(v)).toBeNull()
  })
})
