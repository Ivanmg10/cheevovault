import { fireEvent, render, screen } from '@testing-library/react'
import { useStoryInput } from './useStoryInput'

// jsdom has no PointerEvent, so a pointer event would lose its coordinates: a mouse event carries them.
if (!window.PointerEvent) window.PointerEvent = class extends MouseEvent {} as unknown as typeof PointerEvent

const calls = { next: jest.fn(), prev: jest.fn(), skip: jest.fn() }

function Story() {
  const input = useStoryInput(calls)
  return (
    <div data-testid="root" onPointerDown={input.onPointerDown} onPointerUp={input.onPointerUp} onPointerCancel={input.onPointerCancel}>
      <button type="button" onClick={() => { if (!input.wasSwipe()) calls.next() }}>zone</button>
      <a href="#x">link</a>
    </div>
  )
}

beforeEach(() => jest.clearAllMocks())

test('the arrows move, Escape leaves', () => {
  render(<Story />)
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  fireEvent.keyDown(window, { key: 'ArrowLeft' })
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(calls.next).toHaveBeenCalledTimes(1)
  expect(calls.prev).toHaveBeenCalledTimes(1)
  expect(calls.skip).toHaveBeenCalledTimes(1)
})

test('Space and Enter go on from the page, but a focused control keeps them', () => {
  render(<Story />)
  fireEvent.keyDown(document.body, { key: ' ' })
  fireEvent.keyDown(document.body, { key: 'Enter' })
  expect(calls.next).toHaveBeenCalledTimes(2)
  fireEvent.keyDown(screen.getByRole('button'), { key: 'Enter' })
  fireEvent.keyDown(screen.getByRole('link'), { key: ' ' })
  expect(calls.next).toHaveBeenCalledTimes(2)
})

test('a key with a modifier is the browser\'s, not the story\'s', () => {
  render(<Story />)
  fireEvent.keyDown(window, { key: 'ArrowRight', altKey: true })
  fireEvent.keyDown(window, { key: 'ArrowLeft', metaKey: true })
  expect(calls.next).not.toHaveBeenCalled()
  expect(calls.prev).not.toHaveBeenCalled()
})

test('a swipe left goes on and a swipe right goes back; a short or a mostly vertical one does nothing', () => {
  render(<Story />)
  const root = screen.getByTestId('root')
  const drag = (from: [number, number], to: [number, number]) => {
    fireEvent.pointerDown(root, { clientX: from[0], clientY: from[1] })
    fireEvent.pointerUp(root, { clientX: to[0], clientY: to[1] })
  }
  drag([300, 100], [200, 110])
  expect(calls.next).toHaveBeenCalledTimes(1)
  drag([100, 100], [220, 90])
  expect(calls.prev).toHaveBeenCalledTimes(1)
  drag([100, 100], [130, 100])
  drag([100, 100], [160, 300])
  expect(calls.next).toHaveBeenCalledTimes(1)
  expect(calls.prev).toHaveBeenCalledTimes(1)
})

test('the click that ends a swipe is not a tap', () => {
  render(<Story />)
  const root = screen.getByTestId('root')
  fireEvent.pointerDown(root, { clientX: 300, clientY: 100 })
  fireEvent.pointerUp(root, { clientX: 200, clientY: 100 })
  fireEvent.click(screen.getByRole('button'))
  expect(calls.next).toHaveBeenCalledTimes(1)
  fireEvent.pointerDown(root, { clientX: 10, clientY: 10 })
  fireEvent.pointerUp(root, { clientX: 12, clientY: 10 })
  fireEvent.click(screen.getByRole('button'))
  expect(calls.next).toHaveBeenCalledTimes(2)
})

describe('with a dialog open on top of the story (the share dialog)', () => {
  function StoryWithDialog() {
    const input = useStoryInput(calls)
    return (
      <div data-testid="root" onPointerDown={input.onPointerDown} onPointerUp={input.onPointerUp} onPointerCancel={input.onPointerCancel}>
        <div role="dialog" aria-label="Share">
          <span data-testid="inside">inside</span>
        </div>
      </div>
    )
  }

  test('the keys are the dialog\'s: the story does not move or leave', () => {
    render(<StoryWithDialog />)
    for (const key of ['ArrowRight', 'ArrowLeft', 'Escape', 'Enter']) fireEvent.keyDown(window, { key })
    expect(calls.next).not.toHaveBeenCalled()
    expect(calls.prev).not.toHaveBeenCalled()
    expect(calls.skip).not.toHaveBeenCalled()
  })

  test('a drag inside it is no swipe of the story', () => {
    render(<StoryWithDialog />)
    const inside = screen.getByTestId('inside')
    fireEvent.pointerDown(inside, { clientX: 300, clientY: 100 })
    fireEvent.pointerUp(inside, { clientX: 100, clientY: 100 })
    expect(calls.next).not.toHaveBeenCalled()
  })
})
