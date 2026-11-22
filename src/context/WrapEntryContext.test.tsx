import { render, screen } from '@testing-library/react'
import { WrapEntryProvider, useWrapEntry } from './WrapEntryContext'
import { useWrapEntryYear } from '@/hooks/useWrapEntryYear'
import { useWrapStatus } from '@/hooks/useWrapStatus'
import { usePathname } from 'next/navigation'

jest.mock('@/hooks/useWrapEntryYear', () => ({ useWrapEntryYear: jest.fn() }))
jest.mock('@/hooks/useWrapStatus', () => ({ useWrapStatus: jest.fn() }))
jest.mock('next/navigation', () => ({ usePathname: jest.fn() }))

const refetch = jest.fn()
function Reader() {
  const { year, preview } = useWrapEntry()
  return <p>{`${year}:${preview}`}</p>
}

beforeEach(() => {
  jest.clearAllMocks()
  ;(usePathname as jest.Mock).mockReturnValue('/')
  ;(useWrapStatus as jest.Mock).mockReturnValue({ status: null, isLoading: false, refetch })
})

test('without a provider the way in is off', () => {
  render(<Reader />)
  expect(screen.getByText('null:false')).toBeInTheDocument()
})

test('reads the status of the entry year once, and hands the preview flag on', () => {
  ;(useWrapEntryYear as jest.Mock).mockReturnValue(2026)
  render(<WrapEntryProvider preview><Reader /><Reader /></WrapEntryProvider>)
  expect(useWrapEntryYear).toHaveBeenCalledWith(true)
  expect(useWrapStatus).toHaveBeenCalledWith(2026)
  expect(screen.getAllByText('2026:true')).toHaveLength(2)
})

test('outside the window it asks for no year, so there is no request', () => {
  ;(useWrapEntryYear as jest.Mock).mockReturnValue(null)
  render(<WrapEntryProvider preview={false}><Reader /></WrapEntryProvider>)
  expect(useWrapStatus).toHaveBeenCalledWith(null)
})

test('reads again when the player leaves the wrap pages, so the dot and the button know it was seen', () => {
  ;(useWrapEntryYear as jest.Mock).mockReturnValue(2026)
  ;(usePathname as jest.Mock).mockReturnValue('/wrap/2026')
  const { rerender } = render(<WrapEntryProvider preview={false}><Reader /></WrapEntryProvider>)
  expect(refetch).not.toHaveBeenCalled()
  ;(usePathname as jest.Mock).mockReturnValue('/')
  rerender(<WrapEntryProvider preview={false}><Reader /></WrapEntryProvider>)
  expect(refetch).toHaveBeenCalledTimes(1)
})
