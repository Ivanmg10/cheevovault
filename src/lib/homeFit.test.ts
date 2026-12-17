import { HOME_PROFILE_KEY, homeFit } from './homeFit'

beforeEach(() => {
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => { cb(0); return 0 }) // run at once: no frame left pending
})
afterEach(() => jest.restoreAllMocks())

function withProfile(busy: boolean) {
  const el = document.createElement('main')
  const profile = document.createElement('div')
  profile.setAttribute('data-home-profile', '')
  Object.defineProperty(profile, 'offsetHeight', { configurable: true, get: () => 640 })
  if (busy) profile.innerHTML = '<div aria-busy="true"></div>'
  el.appendChild(profile)
  return el
}

test('remembers how tall the loaded profile ended up, for its skeleton', () => {
  localStorage.clear()
  const cleanup = homeFit(withProfile(false))
  expect(localStorage.getItem(HOME_PROFILE_KEY)).toBe(`${window.innerWidth}:640`)
  cleanup?.()
})

test('never takes a skeleton for the profile', () => {
  localStorage.clear()
  const cleanup = homeFit(withProfile(true))
  expect(localStorage.getItem(HOME_PROFILE_KEY)).toBeNull()
  cleanup?.()
})

test('measured again when the window changes, and not after it is gone', () => {
  const el = withProfile(false)
  const profile = el.firstElementChild!
  const cleanup = homeFit(el)
  Object.defineProperty(profile, 'offsetHeight', { configurable: true, value: 710 })
  window.dispatchEvent(new Event('resize'))
  expect(localStorage.getItem(HOME_PROFILE_KEY)).toBe(`${window.innerWidth}:710`)
  cleanup?.()
  Object.defineProperty(profile, 'offsetHeight', { value: 820 })
  window.dispatchEvent(new Event('resize'))
  expect(localStorage.getItem(HOME_PROFILE_KEY)).toBe(`${window.innerWidth}:710`)
})
