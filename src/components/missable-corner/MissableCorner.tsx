import { IconAlertTriangle } from '@tabler/icons-react'

export default function MissableCorner() {
  return (
    <span aria-hidden="true" className="absolute bottom-0 right-0 flex items-center justify-center w-4 h-4 rounded-tl-box-md bg-danger text-bg-main">
      <IconAlertTriangle size={11} stroke={2.5} />
    </span>
  )
}
