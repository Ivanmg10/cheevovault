/** The story's type scale steps: a screen that does not fit goes down these, in rem (the root font size), never below the last. */
export const FIT_STEPS = [1, 0.9, 0.8, 0.7] as const

/** The first (largest) step at which `fits` holds, or the smallest when none does. */
export function fitScale(fits: (scale: number) => boolean, steps: readonly number[] = FIT_STEPS): number {
  return steps.find((scale) => fits(scale)) ?? steps[steps.length - 1]
}
