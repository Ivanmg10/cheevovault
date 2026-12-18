import { SHOWCASE_GRID, showcaseSlot } from './showcaseLayout'

test('only the first slot spans both columns and both desktop rows', () => {
  expect(SHOWCASE_GRID).toContain('grid-cols-2')
  expect(showcaseSlot(0)).toContain('col-span-2 lg:row-span-2')
  expect(showcaseSlot(1)).not.toContain('span')
})
