// Free content IDs — always accessible without a subscription
export const FREE_EXERCISE_IDS: readonly string[] = [
  'physiological_sigh', // fastest panic off-switch (60 sec)
  'box_breathing',      // Navy SEAL calm technique
  'pmr_quick',          // jaw & shoulder quick release (3 min)
  'cold_splash',        // dive reflex panic circuit-breaker
];

export const FREE_MEDITATION_IDS: readonly string[] = [
  'breathing',       // 5-min anchoring breath
  'body-scan-short', // 3-min quick tension release
  'body-scan-sleep', // 13-min sleep wind-down
];

export const DAILY_SCAN_LIMIT = 2;   // VibeScan scans per day (free tier)
export const DAILY_MSG_LIMIT = 10;   // AI therapist messages per day (free tier)

export const PREMIUM_PRICE = '€4.99 / month';

/** Returns today as 'YYYY-MM-DD' for daily usage tracking. */
export function todayString(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Returns how many times a feature was used today.
 * Resets automatically when the stored date differs from today.
 */
export function getUsageToday(usage: { count: number; date: string }): number {
  return usage.date === todayString() ? usage.count : 0;
}

export function isExerciseFree(id: string): boolean {
  return FREE_EXERCISE_IDS.includes(id);
}

export function isMeditationFree(id: string): boolean {
  return FREE_MEDITATION_IDS.includes(id);
}
