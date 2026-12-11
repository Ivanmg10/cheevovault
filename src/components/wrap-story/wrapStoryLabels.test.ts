import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { en } from '@/translations/en'
import { storyScreens } from '@/utils/wrapStory'
import { buildWrapView } from '@/utils/wrapView'
import { screenLabel } from './wrapStoryLabels'

const view = buildWrapView(wrapSnapshot(), 'UTC')

test('every screen of the story has something to be announced by, and none says "undefined"', () => {
  for (const s of storyScreens(view)) {
    const label = screenLabel(s, view, en, 'en')
    expect(label.trim()).not.toBe('')
    expect(label).not.toContain('undefined')
  }
})

test('says the main figure or name of the screen', () => {
  const at = (key: string) => storyScreens(view).find((s) => s.key === key)!
  expect(screenLabel(at('total'), view, en, 'en')).toBe('This year you earned 2,102 achievements')
  expect(screenLabel(at('chapter:steam'), view, en, 'en')).toBe('Each platform: Steam')
  expect(screenLabel(at('end'), view, en, 'en')).toBe('Until 2027')
})
