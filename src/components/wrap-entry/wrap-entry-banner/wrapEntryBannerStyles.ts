/** The banner's frame: the year's gradient as a 2 px edge around the panel (the panel is a solid card on it). */
export const BANNER_FRAME = 'wrap-root rounded-card bg-wrap-gradient p-0.5'
/** The panel inside the frame: the text on one side and the year's picture (`WrapBannerYear`) on the other, under a wash of the year's pair. */
export const BANNER_PANEL = 'relative isolate overflow-hidden flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 lg:gap-8 rounded-card bg-bg-card px-4 py-5 sm:px-8 sm:py-7 lg:min-h-[15rem] short:py-3'
/** The year's picture box, shared by the banner and its skeleton: below the text on a phone, beside it from lg. */
export const BANNER_YEAR = 'shrink-0 w-full max-w-sm self-center lg:max-w-none lg:w-[clamp(20rem,38vw,38rem)]'
/** The year's pair as two soft washes on the panel: the picture's side and the text's corner. */
export const BANNER_WASH = {
  backgroundImage: 'radial-gradient(ellipse at 82% 55%, color-mix(in srgb, var(--wrap-a) 16%, transparent), transparent 60%), radial-gradient(ellipse at 6% 0%, color-mix(in srgb, var(--wrap-b) 14%, transparent), transparent 55%)',
}
