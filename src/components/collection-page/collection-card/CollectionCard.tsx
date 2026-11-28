import { SURFACE } from '@/components/ui/surface'

/** The card the collection page sits in: the streak page's own (the library surface, its padding and gap), one height in its row. */
export const COLLECTION_CARD = `${SURFACE} p-5 sm:p-[1.375rem] flex flex-col gap-4 enter-card`

export default function CollectionCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div data-tip-bounds className={`${COLLECTION_CARD} h-full ${className}`}>{children}</div>
}
