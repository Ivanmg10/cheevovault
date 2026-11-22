import { render } from '@testing-library/react'
import { createElement } from 'react'
import { fill, fillNodes, listOf, spanText } from './wrapText'

test('fills the holes of a text, and leaves one it has no value for', () => {
  expect(fill('Mostly {platform}, {n} times', { platform: 'Steam', n: 3 })).toBe('Mostly Steam, 3 times')
  expect(fill('From {from} to {to}', { from: 'a' })).toBe('From a to {to}')
})

test('fills holes with nodes, so a part can be drawn apart', () => {
  const { container } = render(createElement('p', null, fillNodes('More than {pct} of them', { pct: createElement('b', null, '97 %') })))
  expect(container.querySelector('b')).toHaveTextContent('97 %')
  expect(container.textContent).toBe('More than 97 % of them')
})

test('lists in the reader\'s language', () => {
  expect(listOf(['RA', 'Steam', 'PlayStation'], 'en')).toBe('RA, Steam, and PlayStation')
  expect(listOf(['RA', 'Steam', 'PlayStation'], 'es')).toBe('RA, Steam y PlayStation')
  expect(listOf(['RA'], 'es')).toBe('RA')
})

test('a span of days is "from a to b", and a single day is "on a"', () => {
  const text = { span: 'from {from} to {to}', spanDay: 'on {date}' }
  expect(spanText('2025-05-14', '2025-05-24', text, 'en')).toBe('from May 14, 2025 to May 24, 2025')
  expect(spanText('2025-05-14', '2025-05-14', text, 'en')).toBe('on May 14, 2025')
})
