import { render, screen } from '@testing-library/react'
import FinishedWord from './FinishedWord'
import { en } from '@/translations/en'

test('hardcore, platinum or 100%, each in its own colour', () => {
  const { rerender } = render(<FinishedWord game={{ hardcore: true }} />)
  expect(screen.getByText(en.achievement.hardcore)).toHaveClass('text-hardcore')
  rerender(<FinishedWord game={{ hardcore: false, platinum: true }} />)
  expect(screen.getByText(en.psn.platinum)).toHaveClass('text-platinum')
  rerender(<FinishedWord game={{ hardcore: false }} />)
  expect(screen.getByText(en.cards.perfectWord)).toHaveClass('text-text-secondary')
})
