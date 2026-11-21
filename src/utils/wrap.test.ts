import { WRAP_YEARS, hexTriplet, wrapStyle, wrapYear } from './wrap'

test('the table is the plan\'s: 2026 Hielo to 2031 Sandía, one row a year', () => {
  expect(WRAP_YEARS.map((y) => [y.year, y.name])).toEqual([[2026, 'Hielo'], [2027, 'Aurora'], [2028, 'Oro'], [2029, 'Atardecer'], [2030, 'Lima'], [2031, 'Sandía']])
  expect(wrapYear(2026)).toMatchObject({ a: '#6ff0de', b: '#a9b6ff', inkDark: '#8ff3e5', inkLight: '#1d706e', opens: '12-25', closes: '01-06' })
  expect(wrapYear(2032)).toBeNull()
})

test('a hex becomes the triplet the theme tokens use', () => {
  expect(hexTriplet('#8ff3e5')).toBe('143 243 229')
  expect(hexTriplet('#000000')).toBe('0 0 0')
})

test('the style carries the pair and both inks as custom properties', () => {
  const style = wrapStyle(wrapYear(2026)!) as Record<string, string>
  expect(style).toEqual({ '--wrap-a': '#6ff0de', '--wrap-b': '#a9b6ff', '--wrap-ink-dark': '143 243 229', '--wrap-ink-light': '29 112 110', '--wrap-hover-dark': '171 246 236', '--wrap-hover-light': '22 84 83' })
})
