'use client'

import dynamic from 'next/dynamic'

const MockPill = process.env.NEXT_PUBLIC_MOCK === '1'
  ? dynamic(() => import('./MockPill'), { ssr: false, loading: () => null })
  : null

export default function MockPillSlot() {
  return MockPill ? <MockPill /> : null
}
