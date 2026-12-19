import { fireEvent, render, screen } from '@testing-library/react'
import { en } from '@/translations/en'
import ShowcasePickerModalSlots from './ShowcasePickerModalSlots'

test('one offset ring marks the active button and each button selects its own place', () => {
  const item = { id: 1, position: 0, source: 'ra' as const, gameId: 1, achievementKey: '1', gameTitle: 'Game', title: 'Held', badge: null, description: null, earnedAt: '2026-01-01' }
  const onSelect = jest.fn()
  render(<ShowcasePickerModalSlots cells={[item, null, null, null, null]} draft={[null, { ...item, title: 'Pick' }, null, null, null]} active={4} onSelect={onSelect} />)
  const buttons = screen.getAllByRole('button')
  expect(buttons).toHaveLength(5)
  expect(buttons[0]).toHaveAccessibleName(en.showcase.replaceThis.replace('{title}', 'Held'))
  expect(buttons[1]).toHaveClass('ring-accent')
  expect(buttons[1]).toHaveAttribute('title', en.showcase.replaceThis.replace('{title}', 'Pick'))
  expect(screen.getByRole('button', { pressed: true })).toBe(buttons[4])
  expect(buttons[4]).toHaveClass('ring-text-main', 'ring-offset-2', 'border-dashed')
  buttons.forEach((button, slot) => {
    fireEvent.click(button)
    expect(onSelect).toHaveBeenLastCalledWith(slot)
  })
})
