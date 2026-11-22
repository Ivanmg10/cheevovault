import { render, screen } from '@testing-library/react'
import { wrapSnapshot } from '@/test-utils/wrapFixtures'
import { buildWrapView } from '@/utils/wrapView'
import WrapStoryFinished from './WrapStoryFinished'

test('the count big as the heading, and what finished them, only the kinds there are', () => {
  const view = buildWrapView(wrapSnapshot())
  render(<WrapStoryFinished view={view} />)
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(String(view.finished.length))
  const kinds = new Set(view.finished.map((g) => g.kind))
  expect(screen.getAllByText(/^(Platinum|Mastery|Completed|Perfect)$/)).toHaveLength(kinds.size)
})
