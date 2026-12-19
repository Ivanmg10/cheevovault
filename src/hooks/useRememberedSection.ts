import { useState } from 'react'
import { useWhenChanged } from './useWhenChanged'

// Client navigation keeps this module alive. A reload starts with an empty map.
const remembered = new Map<string, string>()

export function useRememberedSection(key: string, fallback: string, allowed: string[]) {
  const [value, setValue] = useState(() => remembered.get(key) ?? fallback)
  useWhenChanged([key], () => setValue(remembered.get(key) ?? fallback))

  function set(section: string) {
    remembered.set(key, section)
    setValue(section)
  }

  return [allowed.includes(value) ? value : fallback, set] as const
}
