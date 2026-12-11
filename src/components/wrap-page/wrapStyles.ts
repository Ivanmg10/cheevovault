/**
 * The wrap page's type sizes, one place. Titles, big figures and ranks are the display italic; the sizes grow with the
 * screen (the owner works on 2560 px) and stay readable down to a handheld. `pr-*` is the italic's overhang.
 */
export const WRAP_ACT_TITLE = 'font-display italic font-extrabold leading-none pr-2 text-[clamp(2.5rem,4.4vw,4.5rem)]'
export const WRAP_TITLE = 'font-display italic font-extrabold leading-[0.95] pr-2 text-[clamp(1.75rem,3.4vw,3.5rem)]'
/** The big figure's type alone, for a figure that brings its own padding (the streak's plate). */
export const WRAP_BIG_TYPE = 'font-display italic font-extrabold leading-[0.85] tabular-nums text-[clamp(4.5rem,11vw,10rem)] short:text-[4.5rem]'
/** The big figure: its type, and room on the right so the italic is never cut. */
export const WRAP_BIG = `${WRAP_BIG_TYPE} pr-2`
export const WRAP_FIGURE = 'font-display italic font-extrabold leading-[0.9] pr-1 tabular-nums text-[clamp(2.5rem,5vw,5rem)] short:text-[2.5rem]'
export const WRAP_LINE = 'text-[clamp(0.9375rem,1.3vw,1.375rem)] text-text-secondary'

/** A platform's own colour as a text token and as a custom property (for a bar in a chart that compares platforms, an inline `color`). */
export const PLATFORM_TEXT = { ra: 'text-ra', steam: 'text-steam', psn: 'text-psn', xbox: 'text-xbox' } as const
export const PLATFORM_VAR = { ra: 'var(--color-ra)', steam: 'var(--color-steam)', psn: 'var(--color-psn)', xbox: 'var(--color-xbox)' } as const

/** The page's column: the same in the page and in its skeleton, so the content lands where the skeleton stood. */
export const WRAP_PAGE = 'mx-auto w-full max-w-[1500px] uhd:max-w-[1760px] px-4 sm:px-8 py-8 flex flex-col gap-[clamp(3rem,6vw,6rem)]'
