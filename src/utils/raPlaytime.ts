/**
 * RetroAchievements' `UserTotalPlaytime` (API_GetGameInfoAndUserProgress) is in SECONDS, checked on real answers
 * on 2026-11-22 (Pokémon FireRed, mastered: 59 616 = 16.6 h). The rest of the app keeps minutes.
 * Null for a value that is missing, not a number or negative; 0 stays 0.
 */
export function raPlaytimeMinutes(seconds: unknown): number | null {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds < 0) return null
  return Math.round(seconds / 60)
}
