/** Where the height the profile ended up with is kept (`width:height`, as `RememberedHeight`), for its skeleton. */
export const HOME_PROFILE_KEY = 'block-height:home-profile'

/**
 * Remember the loaded profile's height so its skeleton holds the same room
 * on the next visit, even when the profile changes without resizing the page.
 */
export function homeFit(el: HTMLElement | null) {
  if (!el) return
  let frame = 0
  const fit = () => {
    frame = 0
    const profile = el.querySelector<HTMLElement>('[data-home-profile]')
    if (profile?.offsetHeight && !profile.querySelector('[aria-busy="true"]')) {
      try {
        window.localStorage.setItem(HOME_PROFILE_KEY, `${window.innerWidth}:${profile.offsetHeight}`)
      } catch {
        // Storage blocked: the next load's skeleton just takes its own height.
      }
    }
  }
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(fit)
  }
  const observer = new ResizeObserver(schedule)
  observer.observe(el)
  const remembered = el.querySelector('[data-home-profile]')
  if (remembered) observer.observe(remembered)
  const profile = new MutationObserver(schedule)
  const side = el.querySelector('.home-fit-side')
  if (side) profile.observe(side, { childList: true, subtree: true })
  window.addEventListener('resize', schedule)
  schedule()
  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    profile.disconnect()
    window.removeEventListener('resize', schedule)
  }
}
