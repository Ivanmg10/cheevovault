import { FIT_STEPS, fitScale } from './wrapFit'

test('a screen that fits keeps its size', () => {
  expect(fitScale(() => true)).toBe(1)
})

test('one that does not goes down a step at a time until it does', () => {
  expect(fitScale((s) => s <= 0.8)).toBe(0.8)
})

test('one that never fits ends at the smallest step', () => {
  expect(fitScale(() => false)).toBe(FIT_STEPS[FIT_STEPS.length - 1])
})
