import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { IconX } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import { dismissToast, type Toast } from '@/lib/notify'

/** Allow extra time to read an error or reach an action with the keyboard. */
export const TOAST_MS = { success: 4000, error: 7000, action: 10000 } as const

const TONE = {
  success: 'bg-success-deep',
  error: 'bg-danger-deep',
} as const

/**
 * One toast, on its tone's deep shade. It goes by itself after TOAST_MS, but not while the pointer is on it or it
 * has keyboard focus, so it can always be read to the end.
 */
export default function ToastItem({ toast }: { toast: Toast }) {
  const [paused, setPaused] = useState(false)
  const { T } = useLanguage()
  const reduceMotion = useReducedMotion()
  const duration = toast.action ? TOAST_MS.action : TOAST_MS[toast.kind]

  useEffect(() => {
    if (paused) return
    const timer = setTimeout(() => dismissToast(toast.id), duration)
    return () => clearTimeout(timer)
  }, [paused, toast.id, duration])

  return (
    <motion.li
      layout={!reduceMotion}
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, x: 24 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      role={toast.kind === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`relative overflow-hidden pointer-events-auto flex items-center gap-2.5 rounded-control py-3 pl-4 pr-2.5 text-sm font-semibold text-on-deep shadow-2xl shadow-black/50 ${TONE[toast.kind]}`}
    >
      <p className="flex-1 min-w-0 break-words">{toast.message}</p>
      {toast.action && (
        <button
          onClick={() => {
            toast.action!.onClick()
            dismissToast(toast.id)
          }}
          className="shrink-0 px-2 py-0.5 rounded-chip font-semibold text-on-deep underline underline-offset-3 hover:bg-white/12 focus-ring"
        >
          {toast.action.label}
        </button>
      )}
      <button
        onClick={() => dismissToast(toast.id)}
        aria-label={T.toast.close}
        className="shrink-0 -mr-1 p-0.5 rounded-chip text-on-deep/75 hover:text-on-deep focus-ring"
      >
        <IconX size={16} aria-hidden="true" />
      </button>
      <span
        aria-hidden="true"
        className="absolute left-0 bottom-0 h-0.5 w-full origin-left bg-on-deep opacity-35 animate-[toast-time_linear_forwards] motion-reduce:hidden"
        style={{ animationDuration: `${duration}ms`, animationPlayState: paused ? 'paused' : 'running' }}
      />
    </motion.li>
  )
}
