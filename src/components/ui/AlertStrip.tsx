import type { ReactNode } from 'react'
import { IconAlertTriangle, IconX } from '@tabler/icons-react'
import IconButton from './IconButton'

/**
 * A warning that floats at the very top of every page, over the header (`z-[45]`: under dialogs and toasts), for
 * what only an admin must see (an account of the app that stopped working). It pushes nothing: no spacer, no
 * padding added to the page. Announced at once (`role="alert"`); the X, `onClose`, is the reader's to dismiss it.
 * `children` are the lines of the warning.
 */
export default function AlertStrip({ children, onClose, closeLabel }: { children: ReactNode; onClose: () => void; closeLabel: string }) {
  return (
    <div role="alert" className="fixed inset-x-0 top-0 z-[45] flex items-start gap-2.5 pl-4 pr-2 py-1.5 bg-bg-header/95 backdrop-blur-xl border-b border-danger/35 text-sm shadow-lg shadow-black/40 enter-card">
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-danger/10" />
      <IconAlertTriangle aria-hidden="true" size={16} className="shrink-0 mt-2 text-danger" />
      <div className="flex-1 min-w-0 flex flex-col gap-0.5 py-1.5">{children}</div>
      <IconButton aria-label={closeLabel} onClick={onClose} size="sm">
        <IconX aria-hidden="true" size={16} />
      </IconButton>
    </div>
  )
}
