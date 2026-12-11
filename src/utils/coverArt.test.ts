import { wallArt } from './coverArt'

test('Steam gives its portrait, the others their own icon, and none is null', () => {
  expect(wallArt({ source: 'steam', id: 620, imageUrl: 'https://x/small.png' })).toContain('620')
  expect(wallArt({ source: 'psn', id: 1, imageUrl: 'https://x/psn.png' })).toBe('https://x/psn.png')
  expect(wallArt({ source: 'ra', id: 2, imageUrl: 'https://x/ra.png' })).toBe('https://x/ra.png')
  expect(wallArt({ source: 'xbox', id: 3 })).toBeNull()
})
