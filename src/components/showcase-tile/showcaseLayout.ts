/** The featured item takes two columns (and two rows from lg), the other four one cell each. */
export const SHOWCASE_GRID = 'grid grid-cols-2 lg:grid-cols-4 lg:grid-rows-[repeat(2,minmax(8.75rem,auto))] gap-3'

export function showcaseSlot(index: number) {
  return index === 0 ? 'col-span-2 lg:row-span-2 min-h-36' : 'min-h-36 lg:min-h-0'
}
