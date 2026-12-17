import { fireEvent, render, screen } from '@testing-library/react'
import Figure, { FIGURES_BY_THREE, FIGURES_BY_THREE_TO_LG } from './Figure'

test('bare: a label in sentence case over the figure, in its tone, with the line under it', () => {
  render(<Figure label="Vault Points" value="143,820" sub="this week +48" tone="hardcore" />)
  expect(screen.getByText('Vault Points').className).not.toContain('uppercase')
  expect(screen.getByText('143,820')).toHaveClass('text-hardcore')
  expect(screen.getByText('this week +48')).toBeInTheDocument()
})

test('a colour that is not a theme one wins over the tone', () => {
  render(<Figure label="Streak" value="12" tone="accent" color="rgb(1 2 3)" />)
  const value = screen.getByText('12')
  expect(value).not.toHaveClass('text-accent')
  expect(value).toHaveStyle({ color: 'rgb(1, 2, 3)' })
})

test('card: the number in the reader\'s language, the label first; compact inside a list is a term and its description', () => {
  const { container, rerender } = render(<Figure look="card" label="Games" value={1234} />)
  expect(screen.getByText((1234).toLocaleString('en'))).toHaveClass('text-2xl')
  rerender(<dl><Figure look="card" compact term label="Games" value="12" /></dl>)
  expect(container.querySelector('dt')).toHaveTextContent('Games')
  expect(container.querySelector('dd')).toHaveTextContent('12')
  expect(container.querySelector('dd')).toHaveClass('text-xl')
})

test('a bare figure renders its label, value and sub line; a plain one is no link and no button', () => {
  render(<Figure label="Rank" value="#42" sub="1,000 pts" />)
  expect(screen.getByText('Rank')).toBeInTheDocument()
  expect(screen.getByText('#42')).toBeInTheDocument()
  expect(screen.getByText('1,000 pts')).toBeInTheDocument()
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

test.each([
  ['button', { onClick: jest.fn() }],
  ['link', { href: '/library' }],
] as const)('a bare %s lights its mark and label on hover and keyboard focus', (role, props) => {
  render(<Figure label="Today" value="3" {...props} />)
  const figure = screen.getByRole(role)
  expect(figure).toHaveClass('group/figure', 'focus-ring', 'min-w-24', 'rounded-tile')
  expect(figure).not.toHaveClass('hover:after:bg-ink/5')
  expect(figure.className).not.toContain('skew')
  expect(figure).not.toHaveClass('rounded-chip')
  const mark = figure.querySelector('[data-figure-mark]')
  expect(mark).not.toHaveClass('group-first/figure:hidden')
  expect(mark).toHaveClass('before:content-(--figure-mark)', 'group-first/figure:opacity-0')
  for (const state of ['group-hover/figure', 'group-focus-visible/figure']) {
    expect(mark).toHaveClass(`${state}:text-accent`, `${state}:opacity-100`, `${state}:before:content-(--mark)`, `motion-safe:${state}:translate-x-0.5`)
    expect(screen.getByText('Today')).toHaveClass(`${state}:text-text-main`)
  }
})

test('a static bare figure keeps its first mark hidden even on hover', () => {
  const { container } = render(<Figure label="Today" value="3" />)
  const mark = container.querySelector('[data-figure-mark]')!
  expect(mark).toHaveClass('before:content-(--figure-mark)', 'group-first/figure:hidden')
  expect(mark.className).not.toMatch(/hover|focus-visible/)
})

test.each(['tile', 'card'] as const)('a pressable %s keeps its background hover', look => {
  render(<Figure look={look} label="Today" value="3" onClick={jest.fn()} />)
  expect(screen.getByRole('button')).toHaveClass('text-left', 'hover:bg-ink/5', 'transition-colors', 'focus-ring')
  expect(screen.getByText('Today').className).not.toContain('group-hover/figure')
})

test('a figure uses theme text tokens by default, and a tone overrides them', () => {
  const { rerender } = render(<Figure look="card" label="Games" value="10" />)
  expect(screen.getByText('10').className).toContain('text-text-main')
  expect(screen.getByText('10').className).not.toContain('text-white')
  rerender(<Figure look="card" label="Perfect" value="5" tone="warning" />)
  expect(screen.getByText('5').className).toContain('text-warning')
  rerender(<Figure look="tile" label="Platinum" value="5" tone="platinum" />)
  expect(screen.getByText('5').className).toContain('text-platinum')
  rerender(<Figure label="Today" value="0" tone="muted" />)
  expect(screen.getByText('0').className).toContain('text-text-secondary')
})

test('a bare figure on its way keeps the line under its figure, so the row does not grow when it lands', () => {
  const { container, rerender } = render(<Figure label="Today" value="" loading />)
  expect(container.querySelectorAll('.bg-skeleton')).toHaveLength(2)
  rerender(<Figure label="Level" value="" sub="Steam" loading />)
  expect(container.querySelectorAll('.bg-skeleton')).toHaveLength(1)
  expect(screen.getByText('Steam')).toBeInTheDocument()
})

test('a card on its way hides its number', () => {
  const { container } = render(<Figure look="card" label="Games" value="12" loading />)
  expect(screen.queryByText('12')).not.toBeInTheDocument()
  expect(container.querySelector('.bg-skeleton')).toBeInTheDocument()
})

test('a figure on its way keeps its room and its label', () => {
  const { container } = render(<Figure look="tile" label="Today" value="" loading />)
  expect(screen.getByText('Today')).toBeInTheDocument()
  expect(container.querySelector('.bg-skeleton')).toHaveClass('h-[1lh]')
})

test('with onClick it is a button, with href a link', () => {
  const onClick = jest.fn()
  const { rerender } = render(<Figure label="Games" value="3" onClick={onClick} />)
  fireEvent.click(screen.getByRole('button', { name: /Games/ }))
  expect(onClick).toHaveBeenCalled()
  rerender(<Figure label="Games" value="3" href="/library" />)
  expect(screen.getByRole('link', { name: /Games/ })).toHaveAttribute('href', '/library')
})

test('rows of three hide the mark in front of each row\'s first figure, never the others (#134)', () => {
  const { container } = render(
    <div className={FIGURES_BY_THREE}>
      <Figure label="Today" value="1" />
      <Figure label="Week" value="2" />
    </div>,
  )
  // The rows find the mark by its attribute: the selector and the attribute must keep matching.
  expect(container.querySelectorAll('[data-figure-mark]')).toHaveLength(2)
  expect(FIGURES_BY_THREE).toContain('max-sm:[&>:nth-child(3n+1)>[data-figure-mark]]:hidden')
  expect(FIGURES_BY_THREE_TO_LG).toContain('max-lg:[&>:nth-child(3n+1)>[data-figure-mark]]:hidden')
})

test('display is the page-sized look: the number in the display italic, counting up, with the label above and the line under', () => {
  const { container } = render(<Figure look="display" label="Games played" value={64} sub="in 3 platforms" />)
  expect(screen.getByText('64').closest('.font-display')).toHaveClass('italic', 'font-extrabold')
  expect(screen.getByText('Games played').className).not.toContain('uppercase')
  expect(screen.getByText('in 3 platforms')).toHaveClass('text-xs')
  expect(container.querySelector('[data-figure-mark]')).toBeNull()
})

test('display compact keeps the display italic a size down', () => {
  render(<dl><Figure look="display" compact term label="Finished" value="12" /></dl>)
  const value = screen.getByText('12').closest('dd')!
  expect(value).toHaveClass('font-display', 'italic')
  expect(value.className).toContain('text-[clamp(1.75rem')
})
