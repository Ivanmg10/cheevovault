import { renderHook } from '@testing-library/react'
import { useWrapAccountLink } from './useWrapAccountLink'
import { useWrapEntry } from '@/context/WrapEntryContext'
import { useWrapLatestYear } from '@/hooks/useWrapLatestYear'
import { useWrapStatus } from '@/hooks/useWrapStatus'

jest.mock('@/context/WrapEntryContext', () => ({ useWrapEntry: jest.fn() }))
jest.mock('@/hooks/useWrapLatestYear', () => ({ useWrapLatestYear: jest.fn() }))
jest.mock('@/hooks/useWrapStatus', () => ({ useWrapStatus: jest.fn() }))

const ready = { ready: true, seen: false, preview: false, figures: { achievements: 1, games: 1, finished: 0, covers: [] } }

beforeEach(() => {
  jest.clearAllMocks()
  ;(useWrapStatus as jest.Mock).mockReturnValue({ status: null })
})

test('inside the window it reuses the answer the top bar already read, and asks nothing more', () => {
  ;(useWrapEntry as jest.Mock).mockReturnValue({ year: 2026, preview: false, status: ready, isLoading: false })
  ;(useWrapLatestYear as jest.Mock).mockReturnValue(2026)
  expect(renderHook(() => useWrapAccountLink()).result.current).toBe(2026)
  expect(useWrapStatus).toHaveBeenCalledWith(null)
})

test('after the window it reads the latest year status itself, and links only a ready wrap', () => {
  ;(useWrapEntry as jest.Mock).mockReturnValue({ year: null, preview: false, status: null, isLoading: false })
  ;(useWrapLatestYear as jest.Mock).mockReturnValue(2026)
  ;(useWrapStatus as jest.Mock).mockReturnValue({ status: null })
  expect(renderHook(() => useWrapAccountLink()).result.current).toBeNull()
  expect(useWrapStatus).toHaveBeenCalledWith(2026)
  ;(useWrapStatus as jest.Mock).mockReturnValue({ status: ready })
  expect(renderHook(() => useWrapAccountLink()).result.current).toBe(2026)
  ;(useWrapStatus as jest.Mock).mockReturnValue({ status: { ready: false, seen: false, preview: false } })
  expect(renderHook(() => useWrapAccountLink()).result.current).toBeNull()
})

test('before the first wrap year there is nothing to link and nothing is read', () => {
  ;(useWrapEntry as jest.Mock).mockReturnValue({ year: null, preview: false, status: null, isLoading: false })
  ;(useWrapLatestYear as jest.Mock).mockReturnValue(null)
  expect(renderHook(() => useWrapAccountLink()).result.current).toBeNull()
  expect(useWrapStatus).toHaveBeenLastCalledWith(null)
})
