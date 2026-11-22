import type { WrapScreen } from '@/utils/wrapStory'
import { stageColor, tintArt } from './wrapStoryStage'

const plain: WrapScreen = { key: 'total', id: 'total', act: 'year' }
const goty: WrapScreen = { key: 'goty-hours', id: 'goty-hours', act: 'games' }
const chapter: WrapScreen = { key: 'chapter:steam', id: 'chapter', act: 'platforms', source: 'steam' }

test('a plain screen takes the year\'s first colour, mixed into the theme ground', () => {
  expect(stageColor(plain, null)).toBe('color-mix(in oklab, var(--wrap-a) 10%, rgb(var(--bg-main)))')
})

test('a chapter wears its platform\'s colour, whatever tint there is', () => {
  expect(stageColor(chapter, '1 2 3')).toContain('var(--color-steam)')
})

test('a game of the year wears its cover\'s tint once it is read, the year\'s colour until then', () => {
  expect(stageColor(goty, '10 20 30')).toBe('color-mix(in oklab, rgb(10 20 30) 18%, rgb(var(--bg-main)))')
  expect(stageColor(goty, null)).toContain('var(--wrap-a)')
})

test('a tint is read from the cover of the game on that screen only', () => {
  const art = { byAchievements: 'a.jpg', byHours: 'h.jpg' }
  expect(tintArt({ key: 'goty-achievements', id: 'goty-achievements', act: 'games' }, art)).toBe('a.jpg')
  expect(tintArt(goty, art)).toBe('h.jpg')
  expect(tintArt(plain, art)).toBeNull()
})
