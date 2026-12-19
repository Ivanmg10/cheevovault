import { render, screen } from '@testing-library/react'
import PublicUserSkeleton from './PublicUserSkeleton'

test('announces loading once, in the profile page shape', () => {
  const { container } = render(<PublicUserSkeleton />)

  expect(container.querySelector('.min-h-\\[26rem\\]')?.children).toHaveLength(6)
  expect(screen.getAllByRole('status')).toHaveLength(1)
})
