import { render, screen } from '@testing-library/react'

jest.mock('./MockPill', () => () => <div>Mock loaded</div>)

test('the mock environment loads the client pill', async () => {
  const env = jest.replaceProperty(process, 'env', { ...process.env, NEXT_PUBLIC_MOCK: '1' })
  try {
    const { default: Slot } = await import('./MockPillSlot')
    render(<Slot />)
    expect(await screen.findByText('Mock loaded')).toBeInTheDocument()
  } finally {
    env.restore()
  }
})
