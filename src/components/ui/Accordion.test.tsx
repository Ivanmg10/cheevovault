import { render, screen, fireEvent } from '@testing-library/react'
import AccordionItem from './Accordion'

test('accent keeps the plus disc, thin ring and left bar', () => {
  const { container } = render(<AccordionItem title="Q">A</AccordionItem>)
  const root = container.firstElementChild!
  expect(root).toHaveClass('ring-1')
  expect(root.querySelector(':scope > .bg-accent')).toBeInTheDocument()
  const plus = screen.getByTestId('IconPlus')
  fireEvent.click(screen.getByRole('button'))
  expect(plus.parentElement).toHaveClass('rotate-45', 'bg-accent')
  expect(root).toHaveClass('shadow-lg')
})

test('danger keeps its two-pixel ring and rotates a chevron without a bar', () => {
  const { container } = render(<AccordionItem title="Q" tone="danger">A</AccordionItem>)
  const root = container.firstElementChild!
  const button = screen.getByRole('button')
  expect(root).toHaveClass('ring-2', 'ring-danger/45', 'bg-danger/[0.08]', 'hover:bg-danger/[0.12]')
  expect(root.querySelector(':scope > .left-0')).toBeNull()
  expect(screen.queryByTestId('IconPlus')).toBeNull()
  const chevron = screen.getByTestId('IconChevronDown')
  expect(chevron.parentElement).not.toHaveClass('rotate-180')
  fireEvent.click(button)
  expect(chevron.parentElement).toHaveClass('rotate-180')
  expect(root).toHaveClass('ring-2', 'ring-danger/45', 'bg-danger/[0.08]')
  expect(root).not.toHaveClass('shadow-lg')
})

test('the answer is in the page while closed, but not reachable', () => {
  render(<AccordionItem title="What is it?">An answer.</AccordionItem>)
  const button = screen.getByRole('button', { name: 'What is it?' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  const panel = document.getElementById(button.getAttribute('aria-controls')!)!
  expect(panel).toHaveTextContent('An answer.')
  expect(panel).toHaveAttribute('inert')
})

test('opens and closes, each item on its own', () => {
  render(<><AccordionItem title="One">First.</AccordionItem><AccordionItem title="Two">Second.</AccordionItem></>)
  fireEvent.click(screen.getByRole('button', { name: 'One' }))
  expect(screen.getByRole('button', { name: 'One' })).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByRole('button', { name: 'Two' })).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(screen.getByRole('button', { name: 'One' }))
  expect(screen.getByRole('button', { name: 'One' })).toHaveAttribute('aria-expanded', 'false')
})

test('can start open, and numbers itself only when it is given a place', () => {
  const { rerender } = render(<AccordionItem title="Q" index={2} defaultOpen>A</AccordionItem>)
  expect(screen.getByRole('button', { name: /Q/ })).toHaveAttribute('aria-expanded', 'true')
  expect(screen.getByText('03')).toBeInTheDocument()
  rerender(<AccordionItem title="Q" defaultOpen>A</AccordionItem>)
  expect(screen.queryByText('03')).not.toBeInTheDocument()
})

test('follows open and onOpenChange when it is controlled, and carries its id', () => {
  const onOpenChange = jest.fn()
  const { rerender } = render(<AccordionItem title="Q" id="here" tone="danger" open={false} onOpenChange={onOpenChange}>A</AccordionItem>)
  const button = screen.getByRole('button', { name: 'Q' })
  fireEvent.click(button)
  expect(onOpenChange).toHaveBeenCalledWith(true)
  expect(button).toHaveAttribute('aria-expanded', 'false')
  rerender(<AccordionItem title="Q" id="here" tone="danger" open onOpenChange={onOpenChange}>A</AccordionItem>)
  expect(button).toHaveAttribute('aria-expanded', 'true')
  expect(document.getElementById('here')).toContainElement(button)
})
