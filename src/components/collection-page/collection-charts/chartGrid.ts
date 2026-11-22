/**
 * The charts' grid, shared by the section and its skeleton so nothing moves when the data lands: one column on a phone,
 * two from md, four from xl. Seven cards fill it: the last one takes two columns, so no row is left with a hole.
 */
export const CHART_GRID = 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4'
export const CHART_LAST = 'md:col-span-2'
