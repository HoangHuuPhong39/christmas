export interface CountdownSnapshot {
  targetYear: number;
  isChristmasDay: boolean;
  isChristmasEve: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalMilliseconds: number;
  seasonProgressPercent: number;
}

/**
 * Computes live countdown details toward December 25 (local time).
 * On December 25 itself, marks `isChristmasDay: true` with 0 remaining.
 * Starting December 26, rolls smoothly to December 25 of the following year.
 */
export function getChristmasCountdown(now: Date = new Date()): CountdownSnapshot {
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed (11 = December)
  const date = now.getDate();

  const isChristmasDay = month === 11 && date === 25;
  const isChristmasEve = month === 11 && date === 24;

  const targetYear = month === 11 && date > 25 ? year + 1 : year;
  const targetDate = new Date(targetYear, 11, 25, 0, 0, 0, 0);

  if (isChristmasDay) {
    return {
      targetYear,
      isChristmasDay: true,
      isChristmasEve: false,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalMilliseconds: 0,
      seasonProgressPercent: 100,
    };
  }

  const diffMs = Math.max(0, targetDate.getTime() - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  // Season progress from Dec 1 00:00 of targetYear to Dec 25 00:00 of targetYear
  const seasonStart = new Date(targetYear, 11, 1, 0, 0, 0, 0).getTime();
  const seasonEnd = targetDate.getTime();
  const rawProgress =
    now.getTime() <= seasonStart
      ? 0
      : ((now.getTime() - seasonStart) / (seasonEnd - seasonStart)) * 100;
  const seasonProgressPercent = Math.max(0, Math.min(100, Math.round(rawProgress)));

  return {
    targetYear,
    isChristmasDay: false,
    isChristmasEve,
    days,
    hours,
    minutes,
    seconds,
    totalMilliseconds: diffMs,
    seasonProgressPercent,
  };
}

export function padCountdownUnit(value: number): string {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}
