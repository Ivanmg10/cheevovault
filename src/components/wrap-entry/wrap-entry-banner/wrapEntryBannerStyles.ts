/** The banner's frame: the year's gradient as a 2 px edge around the panel (the panel is a solid card on it). */
export const BANNER_FRAME = 'wrap-root rounded-card bg-wrap-gradient p-0.5'
/** The panel inside the frame: text on one side and the year's covers on the other from `lg`; stacked below. It clips its glow. */
export const BANNER_PANEL = 'relative isolate overflow-hidden flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between lg:gap-10 rounded-card bg-bg-card px-4 py-4 sm:px-8 sm:py-6 short:py-3'
/** The covers' height: the year's games are the banner's picture, not a footnote. */
export const BANNER_COVERS = 'h-24 sm:h-36 lg:h-44 short:h-24'
/**
 * Where the covers sit: under the text on a phone, fading out to the right; from `lg` the panel's right side, behind the
 * text's edge, fading into the panel towards the text (the owner: the covers melt into the background).
 */
export const BANNER_COVER_BOX = 'min-w-0 [mask-image:linear-gradient(to_left,transparent,black_35%)] lg:[mask-image:linear-gradient(to_right,transparent,black_45%)] lg:absolute lg:inset-y-0 lg:right-0 lg:w-[52%] 2xl:w-[62%] lg:grid lg:content-center lg:pr-8'
