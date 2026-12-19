import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { IconCheck, IconX } from '@tabler/icons-react'
import { useLanguage } from '@/context/LanguageContext'
import { dismissToast, type Toast } from '@/lib/notify'

/** Allow extra time to read an error or reach an action with the keyboard. */
export const TOAST_MS = { success: 4000, error: 7000, action: 10000 } as const

const TONE = {
  success: 'bg-success-deep',
  error: 'bg-danger-deep',
} as const

function SolidExclamation() {
  return (
    <svg data-icon="exclamation" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="10" y="3.5" width="4" height="11" rx="2" />
      <circle cx="12" cy="19" r="2.2" />
    </svg>
  )
}

/**
 * One toast, on its tone's deep shade. It goes by itself after TOAST_MS, but not while the pointer is on it or it
 * has keyboard focus, so it can always be read to the end. The icon says success or failure as well as the colour.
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
      className={`relative overflow-hidden pointer-events-auto flex items-center gap-2.5 rounded-control p-2 pb-2.5 text-sm font-semibold text-on-deep shadow-2xl shadow-black/50 ${TONE[toast.kind]}`}
    >
      <motion.span
        initial={reduceMotion ? false : { scale: 0.6 }}
        animate={reduceMotion ? undefined : { scale: 1 }}
        transition={{ type: 'spring', stiffness: 500, damping: 18, delay: 0.1 }}
        className="size-8 shrink-0 grid place-items-center rounded-icon bg-white/12"
      >
        {toast.kind === 'success' ? <IconCheck size={18} stroke={2.4} aria-hidden="true" /> : <SolidExclamation />}
      </motion.span>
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
