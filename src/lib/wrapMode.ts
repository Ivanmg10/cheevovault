/**
 * Whether a player may build their own wrap before it is due (`WRAP_PREVIEW=true`, #172): a preview with the data up to
 * that moment, to try the page before 24 December. Off unless set, and left off in production until December.
 */
export function wrapPreviewOn(): boolean {
  return process.env.WRAP_PREVIEW === 'true'
}
